import { describe, expect, it } from "vitest";
import { daysIn, mergeRecap } from "../src/note";
import type { Recap } from "../src/types";

const recap = (days: Record<string, string>, time: string): Recap => ({
  at: "",
  now: "## Working on\n\n- w\n\n## Planned\n\n- p",
  days: Object.entries(days).map(([date, markdown]) => ({ date, markdown })),
  footer: `*Updated ${time}.*`,
  missing: [],
});

describe("mergeRecap", () => {
  it("keeps one section per day, newest first, and older days", () => {
    const first = mergeRecap("", recap({ "2026-12-19": "- old", "2026-12-26": "- a" }, "1"));
    const next = mergeRecap(first, recap({ "2026-12-27": "- new $&", "2026-12-26": "- b" }, "2"));
    expect([...daysIn(next)]).toEqual([
      ["2026-12-27", "- new $&"],
      ["2026-12-26", "- b"],
      ["2026-12-19", "- old"],
    ]);
    expect(next).toContain("## Sunday, 2026-12-27");
    expect(next.match(/^## Working on$/gm)).toHaveLength(1);
  });

  it("keeps the items of a machine that could not be read", () => {
    const first = mergeRecap(
      "",
      recap({ "2026-12-26": "### a\n\n- mac\n- remote *(arx)*\n\n### b\n\n- only *(arx)*" }, "1"),
    );
    const next = mergeRecap(first, { ...recap({ "2026-12-26": "### a\n\n- new" }, "2"), missing: ["arx"] });
    expect(daysIn(next).get("2026-12-26")).toBe(
      "### a\n\n- new\n- remote *(arx)*\n\n### b\n\n- only *(arx)*",
    );
  });

  it("counts items per project in the overview", () => {
    const note = mergeRecap("", recap({ "2026-12-27": "### a\n\n- one\n- two" }, "1"));
    expect(note).toContain("| a |  |  | 2 |");
  });

  it("keeps the user's text around the block", () => {
    const first = `intro\n\n${mergeRecap("", recap({}, "1"))}\n## Mine\n\nkeep`;
    const next = mergeRecap(first, recap({}, "2"));
    expect(next).toBe(first.replace("Updated 1", "Updated 2"));
  });
});
