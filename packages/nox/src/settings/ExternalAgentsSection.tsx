/** @jsxImportSource @solidjs/web */
import { createSignal, For, Show, onCleanup } from "solid-js";
import { nox } from "@nox/core/bridge";
import { Button } from "@nox/ui/Button";
import { ToggleRow } from "@nox/ui/Controls";
import { card } from "@nox/ui/styles";
import type { ExternalAction, ExternalStatus } from "../bridge";

export function ExternalAgentsSection() {
  const [state, setState] = createSignal<ExternalStatus>({
    enabled: false,
    write: false,
    activity: [],
  });
  const [message, setMessage] = createSignal("");
  const [busy, setBusy] = createSignal(false);
  async function update(action: ExternalAction) {
    if (busy()) return;
    setBusy(true);
    try {
      const result = await nox.externalAgents!.settings(action);
      setState(result);
      if (action !== "status") {
        setMessage(
          action === "config" || action === "copy"
            ? "Copied to clipboard."
            : action === "rotate"
            ? "Previous token revoked. Update your clients."
            : "",
        );
      }
    } catch (error) {
      setMessage(String(error));
    } finally {
      setBusy(false);
    }
  }
  void update("status");
  const timer = setInterval(() => void update("status"), 5000);
  onCleanup(() => clearInterval(timer));

  return (
    <section class={card + " flex flex-col gap-4 p-4 text-sm"}>
      <ToggleRow
        title="Local MCP server"
        detail="Clients with the token can search and read every note in this library. Turning this off revokes the token."
        checked={state().enabled}
        onChange={(on) => void update(on ? "enable" : "disable")}
      />
      <Show when={state().enabled}>
        <code>{state().url ?? "Offline"}</code>
        <ToggleRow
          title="Allow changes"
          detail="Also allow edits, navigation, canvas screenshots, exports and changes to workspace preferences."
          checked={state().write}
          onChange={(on) => void update(on ? "write" : "read")}
        />
        <p class="m-0 text-xs text-surface-muted">
          Choose Streamable HTTP in your client and paste the token as a bearer
          token. The JSON configuration includes the secret. Share it only with
          trusted clients.
        </p>
        <div class="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={!state().url}
            onClick={() => void update("config")}
          >
            Copy JSON config
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!state().url}
            onClick={() => void update("copy")}
          >
            Copy token
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void update("rotate")}
          >
            Replace token
          </Button>
        </div>
      </Show>
      <Show when={state().error || message()}>
        <div role="status">{state().error || message()}</div>
      </Show>
      <h3 class="m-0 font-semibold">Recent activity</h3>
      <For
        each={state().activity}
        fallback={
          <span class="text-surface-muted">No calls this session.</span>
        }
      >
        {(entry) => (
          <div class="flex justify-between gap-2 text-xs">
            <code>{entry.name}</code>
            <span>
              {entry.ok ? "Completed" : "Failed"} ·{" "}
              {new Date(entry.time).toLocaleTimeString()}
            </span>
          </div>
        )}
      </For>
    </section>
  );
}
