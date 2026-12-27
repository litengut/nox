import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { defineMainExtension } from "@nox/core/mainExtensions";
import { z } from "zod";
import type { Recap, RecapApi, RecapRequest } from "../types";
import { collectThreads, dayOf, type ChatThread } from "./collect";
import { summarizeDay, summarizeNow } from "./summarize";

/** `recap.json` in the app's data folder. Every field is optional. */
const config = z.object({
  /** Other machines with T3 Code, reachable with `ssh <host>` without a password. */
  sshHosts: z.array(z.string().regex(/^[\w.@][\w.@-]*$/)).default([]),
  /** Machines the recap cannot read, named in its footer. */
  notCovered: z.array(z.string()).default([]),
  model: z.string().default("claude-sonnet-5-5"),
});

async function readConfig(userData: string) {
  const text = await readFile(join(userData, "recap.json"), "utf8").catch((error) => {
    if (error.code === "ENOENT") return "{}";
    throw error;
  });
  return config.parse(JSON.parse(text));
}

const request = z.object({
  finalDays: z.array(z.string()).default([]),
  since: z.string().optional(),
});

/** The last seven days, today first. */
function lastWeek(now: Date) {
  return Array.from({ length: 7 }, (_, ago) => {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - ago);
    return day;
  });
}

/** Reads the last week's chats on every configured machine and writes what is new. */
export async function buildRecap(options: {
  request: RecapRequest;
  userData: string;
  cwd: string;
  packaged: boolean;
  signal: AbortSignal;
}): Promise<Recap | null> {
  const { userData, cwd, packaged, signal } = options;
  const { finalDays, since } = request.parse(options.request);
  const { sshHosts, notCovered, model } = await readConfig(userData);
  const now = new Date();
  const week = lastWeek(now);
  const today = dayOf(now);

  const machines = [{ machine: "this Mac" }, ...sshHosts.map((host) => ({ machine: host, host }))];
  const missing = [...notCovered];
  const read = await Promise.allSettled(
    machines.map((source) => collectThreads({ ...source, week: week[week.length - 1], signal })),
  );
  const threads: ChatThread[] = [];
  const covered: string[] = [];
  read.forEach((result, index) => {
    const { machine } = machines[index];
    if (result.status === "fulfilled") {
      threads.push(...result.value);
      covered.push(machine);
    } else {
      missing.push(`${machine} (${String(result.reason.message).split("\n")[0]})`);
    }
  });
  if (!covered.length) throw new Error(`No T3 Code chats could be read: ${missing.join("; ")}`);

  const dates = week.map(dayOf).filter((date) => date === today || !finalDays.includes(date));
  const unchanged =
    !!since && dayOf(since) === today && dates.length === 1 && threads.every((t) => t.lastAt <= since);
  if (unchanged) return null;

  // Over the limit, settled threads go first.
  threads.sort((a, b) => Number(a.settled) - Number(b.settled) || b.lastAt.localeCompare(a.lastAt));
  const recent = threads.slice(0, 300);
  const run = { model, signal, runtime: { cwd, packaged } };
  const current = summarizeNow(today, recent, run);
  const days: Recap["days"] = [];
  // A few days at a time: the first run writes the whole week.
  for (let offset = 0; offset < dates.length; offset += 3) {
    days.push(
      ...(await Promise.all(
        dates.slice(offset, offset + 3).map(async (date) => ({
          date,
          markdown: await summarizeDay(date, threads, run),
        })),
      )),
    );
  }

  const footer = [
    `Updated ${today} ${now.toTimeString().slice(0, 5)} from ${covered.join(", ")}.`,
    missing.length ? `Not included: ${missing.join("; ")}.` : "",
  ]
    .filter(Boolean)
    .join(" ");
  return { at: now.toISOString(), now: await current, days, footer: `*${footer}*` };
}

/** Daily recap's main-process handlers on `ext:recap:<method>`. */
export const recapMainExtension = defineMainExtension({
  id: "recap",
  activateMain(ext) {
    let running: Promise<Recap | null> | undefined;
    const run: RecapApi["run"] = (asked) =>
      (running ??= buildRecap({
        request: asked,
        userData: ext.userData,
        cwd: ext.workingDirectory,
        packaged: ext.packaged,
        signal: AbortSignal.timeout(8 * 60_000),
      }).finally(() => (running = undefined)));
    ext.handle("run", run);
  },
});
