import { randomBytes, randomUUID } from "node:crypto";
import {
  existsSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import {
  app,
  clipboard,
  ipcMain,
  safeStorage,
  type WebContents,
} from "electron";
import { startNoxMcpServer, type LocalMcpServer } from "@nox/ai/mcpServer";
import type { AgentToolSpec, ToolReply } from "@nox/ai/types";
import type { ExternalAction, ExternalStatus } from "@nox/app/bridge";
import { isAppFrame } from "./ipc";

const port = 47831;

export function registerExternalAgents(
  windowContents: () => WebContents | undefined,
) {
  const file = path.join(app.getPath("userData"), "external-agents.json");
  const pending = new Map<string, (reply: ToolReply) => void>();
  const activity: ExternalStatus["activity"] = [];
  let server: LocalMcpServer | undefined;
  let owner: WebContents | undefined;
  let tools: AgentToolSpec[] = [];
  let token = "";
  let write = false;
  let error: string | undefined;
  let generation = 0;

  // Serialize startup, renderer reloads and permission changes.
  let queue = Promise.resolve();
  function enqueue(task: () => Promise<void>) {
    queue = queue.then(task).catch((cause) => {
      error = String(cause);
    });
    return queue;
  }

  async function stop() {
    generation++;
    for (const [id, finish] of pending)
      finish({ id, error: "Nox disconnected." });
    const previous = server;
    server = undefined;
    await previous?.close();
  }

  async function start() {
    const current = generation;
    server = await startNoxMcpServer(
      async (name, args) => {
        if (current !== generation || !owner || owner.isDestroyed())
          throw new Error("Nox disconnected.");
        const id = randomUUID();
        const entry = { name, time: Date.now(), ok: false };
        try {
          const result = await new Promise<unknown>((resolve, reject) => {
            const timer = setTimeout(
              () => finish({ id, error: "Nox timed out." }),
              60000,
            );
            function finish(reply: ToolReply) {
              clearTimeout(timer);
              pending.delete(id);
              if (reply.error) reject(new Error(reply.error));
              else resolve(reply.result);
            }
            pending.set(id, finish);
            try {
              owner!.send("external:call", {
                id,
                chatId: "external",
                name,
                args,
              });
            } catch (cause) {
              finish({ id, error: String(cause) });
            }
          });
          entry.ok = true;
          return result;
        } finally {
          activity.unshift(entry);
          activity.splice(30);
        }
      },
      tools,
      { port, token, write },
    );
  }

  ipcMain.on("external:reply", (event, reply: ToolReply) => {
    if (event.sender === owner && isAppFrame(event.sender, event.senderFrame))
      pending.get(reply.id)?.(reply);
  });

  ipcMain.on("external:ready", (event, specs: AgentToolSpec[]) => {
    const sender = event.sender;
    if (!isAppFrame(sender, event.senderFrame) || sender !== windowContents())
      return;
    if (owner !== sender) {
      sender.once("destroyed", () => {
        if (owner === sender) {
          owner = undefined;
          void enqueue(stop);
        }
      });
      sender.on("did-start-navigation", ({ isMainFrame, isSameDocument }) => {
        if (isMainFrame && !isSameDocument && owner === sender)
          void enqueue(stop);
      });
    }
    owner = sender;
    void enqueue(async () => {
      await stop();
      tools = specs;
      error = undefined;
      if (!existsSync(file)) return;
      const saved = JSON.parse(readFileSync(file, "utf8"));
      token = safeStorage.decryptString(Buffer.from(saved.secret, "base64"));
      if (!/^[a-f0-9]{64}$/.test(token))
        throw Error("Invalid external agent token.");
      write = saved.write === true;
      await start();
    });
  });

  ipcMain.handle(
    "external:settings",
    async (event, action: ExternalAction): Promise<ExternalStatus> => {
      if (
        !isAppFrame(event.sender, event.senderFrame) ||
        event.sender !== owner
      )
        throw Error("External agents unavailable.");
      await enqueue(async () => {
        if (action === "status") return;
        if (action === "copy" || action === "config") {
          if (!server) throw Error("Server offline.");
          const headers = { Authorization: `Bearer ${token}` };
          clipboard.writeText(
            action === "copy"
              ? token
              : JSON.stringify(
                  {
                    mcpServers: {
                      nox: { type: "http", url: server.url, headers },
                    },
                  },
                  null,
                  2,
                ),
          );
          return;
        }
        await stop();
        error = undefined;
        if (action === "disable") {
          rmSync(file, { force: true });
          token = "";
          write = false;
          return;
        }
        if (
          !safeStorage.isEncryptionAvailable() ||
          (process.platform === "linux" &&
            safeStorage.getSelectedStorageBackend() === "basic_text")
        )
          throw Error("Unlock your system keyring to enable external agents.");
        if (action === "enable" || action === "rotate")
          token = randomBytes(32).toString("hex");
        if (!token) throw Error("Enable external agents first.");
        if (action !== "rotate") write = action === "write";
        const secret = safeStorage.encryptString(token).toString("base64");
        writeFileSync(file + ".tmp", JSON.stringify({ secret, write }), {
          mode: 0o600,
        });
        renameSync(file + ".tmp", file);
        await start();
      });
      return {
        enabled: existsSync(file),
        write,
        url: server?.url,
        error,
        activity,
      };
    },
  );
}
