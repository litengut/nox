/** @jsxImportSource @solidjs/web */
import { MonitorDown, RotateCcw } from "lucide";
import { defineExtension, points, useServices } from "@nox/core/extensions";
import type { CoreServices } from "@nox/core/extensions";
import { Button } from "@nox/ui/Button";
import { cn } from "@nox/ui/cn";
import { card } from "@nox/ui/styles";
import { approveSamples } from "./library/approve";
import { resetDemo } from "./storage";

const askToReset = (services: Pick<CoreServices, "ui">) =>
  services.ui.ask({
    title: "Reset demo",
    label: "",
    value: "",
    detail: "Delete every note and change you made in this demo, and start again with the sample notes?",
    confirmLabel: "Reset demo",
    destructive: true,
    confirm: resetDemo,
  });

function DemoSection() {
  const services = useServices();
  return (
    <section class={cn(card, "flex flex-wrap items-center justify-between gap-3 px-[18px] py-3.5")}>
      <div class="min-w-0 flex-1">
        <h2 class="text-[13.5px] font-semibold">Your notes stay in this browser</h2>
        <p class="m-0 text-xs text-surface-muted">
          Nothing is uploaded. Clearing this site's data deletes them. The desktop app saves notes as
          files, and adds Claude, Git sync, OneNote, publishing and semantic search.
        </p>
      </div>
      <Button size="sm" variant="outline" onClick={() => askToReset(services)}>
        Reset demo
      </Button>
    </section>
  );
}

/** What only the demo has: its settings page, and keys for the commands whose own keys belong to the browser. */
export const demoExtension = defineExtension({
  id: "demo",
  name: "Web demo",
  locked: true,
  activate(ext) {
    ext.contribute(points.settingsSections, {
      id: "demo",
      label: "Web demo",
      hint: "Where notes are kept",
      description: "This is Nox running in your browser with sample notes.",
      icon: MonitorDown,
      order: 50,
      component: DemoSection,
    });
    ext.contribute(points.commands, {
      id: "demo.reset",
      category: "Settings and sync",
      title: "Reset demo",
      icon: RotateCcw,
      run: () => askToReset(ext.services),
    });
    // Browsers keep Mod+N, Mod+T and Mod+Shift+N for themselves.
    for (const [key, command] of [
      ["Mod+Alt+N", "notes.newCanvas"],
      ["Mod+Alt+Shift+N", "notes.newMarkdown"],
    ] as const)
      ext.contribute(points.keybindings, { key, command, weight: "extension" });
    // Approvals are signals, which can't change while extensions activate.
    queueMicrotask(approveSamples);
  },
});
