import "@nox/workspace/augment";
import { defineExtension, points } from "@nox/core/extensions";
import { formatError } from "@nox/core/logFormat";
import { isKind } from "@nox/core/notes";
import { ListChecks } from "lucide";
import { z } from "zod";
import { recapApi } from "./client";
import { daysIn, mergeRecap } from "./note";

/** Marks the recap note, so every run updates it instead of adding one. */
const logProperty = "recap:log";
/** When the note was last written. */
const updatedProperty = "recap:updated";

const hour = 60 * 60_000;

/** The local calendar day of an ISO time. */
const dayOf = (iso: string) => new Date(iso).toLocaleDateString("sv-SE");

export const recapExtension = defineExtension({
  id: "recap",
  name: "Daily recap",
  description:
    "Keeps one note, updated hourly, with what you are working on, what is planned and what you did each day, from your T3 Code chats.",
  activate(ext) {
    const { services } = ext;
    for (const [id, name] of [
      [logProperty, "Recap note"],
      [updatedProperty, "Recap updated"],
    ]) {
      ext.contribute(points.properties, {
        property: {
          id,
          key: id.replace(":", "-"),
          name,
          type: { id: "text" },
          access: "readonly",
          icon: "Idea",
          hideWhenEmpty: true,
        },
        stored: true,
      });
    }

    const findNote = () =>
      services.notes.latest().find((note) => note.properties[logProperty] === "yes");

    /** Brings the note up to date; with `force`, rewrites the last week even without new chats. */
    const write = async (force: boolean) => {
      const before = findNote();
      const updated = before?.properties[updatedProperty];
      const since = typeof updated === "string" ? updated : undefined;
      // A day is final once the note was written after it ended.
      // A forced run rewrites the whole week, to pick up machines that were unreachable.
      const finalDays =
        !force && since && before && isKind(before, "markdown")
          ? [...daysIn(before.text).keys()].filter((date) => date < dayOf(since))
          : [];
      const recap = await recapApi.invoke("run", { finalDays, ...(!force && { since }) });
      // Looked up again: the run takes a while.
      const note = findNote();
      if (!recap) return note?.id;
      if (note && isKind(note, "markdown")) {
        services.notes.update(note.id, (current) =>
          isKind(current, "markdown")
            ? {
                ...current,
                text: mergeRecap(current.text, recap),
                properties: { ...current.properties, [updatedProperty]: recap.at },
              }
            : current,
        );
        return note.id;
      }
      return services.notes.create("markdown", {
        text: mergeRecap("", recap),
        properties: {
          title: "Daily recap",
          tags: ["recap"],
          "no-ai-index": true,
          [logProperty]: "yes",
          [updatedProperty]: recap.at,
        },
      }).id;
    };

    let running: Promise<string | undefined> | undefined;
    let checked = 0;
    const update = (force: boolean) => {
      checked = Date.now();
      return (running ??= write(force).finally(() => (running = undefined)));
    };

    // Checks every minute, so it also runs soon after launch and after sleep.
    const timer = setInterval(() => {
      if (!services.library.ready() || services.library.busy()) return;
      if (Date.now() - checked < hour) return;
      update(false).catch((error) => services.ui.message(`Recap failed: ${formatError(error)}`));
    }, 60_000);
    ext.track(() => clearInterval(timer));

    ext.contribute(points.commands, {
      id: "recap.today",
      category: "Notes",
      title: "Update daily recap",
      keywords: ["done", "working", "planned", "standup", "today", "week"],
      icon: ListChecks,
      args: z.object({}),
      agent: {
        name: "daily_recap",
        description:
          "Update the recap note: what the user is working on, has planned and did each day, from their T3 Code chats. Takes about a minute.",
        label: "Updated the daily recap",
      },
      run: async (_args, ctx) => {
        services.ui.message("Reading your chats…");
        try {
          const id = await update(true);
          services.ui.message("");
          if (ctx.source !== "agent" && id)
            services.spaces.open({ type: "note", id }, { keep: true });
          return { noteId: id };
        } catch (error) {
          services.ui.message(`Recap failed: ${formatError(error)}`);
          if (ctx.source === "agent") throw error;
        }
      },
    });
  },
});
