import { describe, expect, it } from "vitest";
import { daysIn, finishedIn, mergeRecap } from "../src/note";
import type { Recap } from "../src/types";

const recap = (days: Record<string, string>, time: string): Recap => ({
  at: "",
  today: "2026-12-27",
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

  it("moves a ticked open item to today and keeps it", () => {
    const first = mergeRecap("", {
      ...recap({}, "1"),
      now: "## Working on\n\n### a\n\n- [ ] ship it\n\n## Planned\n\nNothing planned.",
    });
    const ticked = first.replace("- [ ] ship it", "- [x] ship it");
    expect(finishedIn(ticked)).toEqual(["ship it"]);
    const next = mergeRecap(ticked, recap({ "2026-12-27": "Nothing finished." }, "2"));
    const after = mergeRecap(next, recap({ "2026-12-27": "### a\n\n- [x] other" }, "3"));
    expect(daysIn(after).get("2026-12-27")).toBe(
      "### a\n\n- [x] other\n- [x] ship it *(ticked by you)*",
    );
  });

  it("moves a ticked item of an unreachable machine once", () => {
    const now = "## Working on\n\n### a\n\n- [ ] remote *(arx)*\n\n## Planned\n\nNothing planned.";
    const first = mergeRecap("", { ...recap({}, "1"), now });
    const offline = (day: string, time: string) => ({
      ...recap({ [day]: "Nothing finished." }, time),
      today: day,
      missing: ["arx"],
    });
    const next = mergeRecap(first.replace("- [ ] remote", "- [x] remote"), offline("2026-12-27", "2"));
    const after = mergeRecap(next, offline("2026-12-28", "3"));
    expect(after.match(/remote/g)).toHaveLength(1);
    expect(daysIn(after).get("2026-12-27")).toContain("remote *(arx)* *(ticked by you)*");
  });

  it("keeps the user's text around the block", () => {
    const first = `intro\n\n${mergeRecap("", recap({}, "1"))}\n## Mine\n\nkeep`;
    const next = mergeRecap(first, recap({}, "2"));
    expect(next).toBe(first.replace("Updated 1", "Updated 2"));
  });
});
