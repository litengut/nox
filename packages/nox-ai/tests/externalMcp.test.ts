import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { expect, it, vi } from "vitest";
import { startNoxMcpServer } from "../src/mcpServer";

const tools = ["read_note", "edit_canvas", "create_note"].map((name) => ({
  name,
  label: name,
  description: name,
  inputSchema: { type: "object" },
}));

it.each([false, true])(
  "authenticates external MCP calls and enforces write=%s",
  async (write) => {
    const call = vi.fn(async (name: string, args: unknown) => ({ name, args }));
    const server = await startNoxMcpServer(call, tools, {
      port: 0,
      token: "test-secret",
      write,
    });
    const client = new Client({ name: "test", version: "1" });
    const headers = { Authorization: "Bearer test-secret" };
    try {
      expect((await fetch(server.url)).status).toBe(401);
      expect(
        (
          await fetch(server.url, {
            headers: { Authorization: "Bearer wrong" },
          })
        ).status,
      ).toBe(401);
      expect(
        (
          await fetch(server.url, {
            headers: { ...headers, Origin: "https://example.com" },
          })
        ).status,
      ).toBe(403);
      await client.connect(
        new StreamableHTTPClientTransport(new URL(server.url), {
          requestInit: { headers },
        }),
      );
      expect((await client.listTools()).tools.map((t) => t.name)).toEqual(
        write ? tools.map((t) => t.name) : ["read_note"],
      );
      for (const { name } of tools) {
        const result = await client
          .callTool({ name, arguments: {} })
          .catch(() => ({ isError: true }));
        if (write || name === "read_note") {
          expect(result.isError).toBeFalsy();
          expect(call).toHaveBeenCalledWith(name, {});
        } else {
          expect(result.isError).toBe(true);
          expect(call).not.toHaveBeenCalledWith(name, {});
        }
      }
    } finally {
      await client.close();
      await server.close();
    }
  },
);
