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

/** The items of a grouped list, by project heading. */
function groups(list: string) {
  const result = new Map<string, string[]>();
  let project = "";
  for (const line of list.split("\n")) {
    if (line.startsWith("- ")) project = line;
    else if (line.startsWith("  - ")) result.set(project, [...(result.get(project) ?? []), line]);
  }
  return result;
}

/** `next`, plus the items of `old` that came from a machine in `missing`. */
function keep(old: string, next: string, missing: string[]) {
  const all = groups(next);
  let kept = false;
  for (const [project, lines] of groups(old)) {
    const lost = lines.filter(
      (line) =>
        missing.some((name) => line.endsWith(`*(${name})*`)) && !all.get(project)?.includes(line),
    );
    if (!lost.length) continue;
    kept = true;
    all.set(project, [...(all.get(project) ?? []), ...lost]);
  }
  if (!kept) return next;
  return [...all].map(([project, lines]) => [project, ...lines].join("\n")).join("\n");
}

/** The body under `## title` in the generated block. */
const section = (markdown: string, title: string) =>
  markdown
    .split(/^(?=## )/m)
    .find((part) => part.startsWith(`## ${title}\n`))
    ?.slice(title.length + 4)
    .trim() ?? "";

/**
 * Writes `recap` into the note: the current work, then one section per day,
 * newest first. Older days, the user's text around the block and the items of
 * machines that could not be read this time stay.
 */
export function mergeRecap(text: string, { now, days, footer, missing }: Recap): string {
  const old = block.exec(text)?.[0] ?? "";
  const all = daysIn(text);
  for (const { date, markdown } of days) all.set(date, keep(all.get(date) ?? "", markdown, missing));
  const current = ["Working on", "Planned"].map(
    (title) => `## ${title}\n\n${keep(section(old, title), section(now, title), missing)}`,
  );
  const sections = [...all]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, markdown]) => `${heading(date)}\n\n${markdown}`);
  const next = [...current, ...sections, footer].join("\n\n");
  if (block.test(text)) return text.replace(block, () => next);
  return text.trim() ? `${next}\n\n${text}` : `${next}\n`;
}
