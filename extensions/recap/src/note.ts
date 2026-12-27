import type { Recap } from "./types";

// The generated block runs from its first heading to its "Updated" line, so it
// needs no marker comments, which the editor would show.
const block = /^## Working on$[\s\S]*?^\*Updated [^\n]*\*$/m;
const dayHeading = /^## \w+, (\d{4}-\d{2}-\d{2})$/;

/** The day sections already in the note, as date → list. */
export function daysIn(text: string): Map<string, string> {
  const days = new Map<string, string>();
  const generated = block.exec(text)?.[0].replace(/^\*Updated [^\n]*\*$/m, "") ?? "";
  for (const section of generated.split(/^(?=## )/m)) {
    const [heading, ...body] = section.split("\n");
    const date = dayHeading.exec(heading)?.[1];
    if (date) days.set(date, body.join("\n").trim());
  }
  return days;
}

const heading = (date: string) => {
  const weekday = new Date(`${date}T12:00`).toLocaleDateString("en-US", { weekday: "long" });
  return `## ${weekday}, ${date}`;
};

/**
 * Writes `recap` into the note: the current work, then one section per day,
 * newest first. Older days and the user's text around the block stay.
 */
export function mergeRecap(text: string, { now, days, footer }: Recap): string {
  const all = daysIn(text);
  for (const { date, markdown } of days) all.set(date, markdown);
  const sections = [...all]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, markdown]) => `${heading(date)}\n\n${markdown}`);
  const next = [now, ...sections, footer].join("\n\n");
  if (block.test(text)) return text.replace(block, () => next);
  return text.trim() ? `${next}\n\n${text}` : `${next}\n`;
}
