import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { defineMainExtension } from "@nox/core/mainExtensions";
import { z } from "zod";
import type { Recap, RecapApi, RecapRequest } from "../types";
import { collectThreads, dayOf, type ChatThread } from "./collect";
import { summarizeDay, summarizeNow } from "./summarize";

const sshHost = z.string().regex(/^[\w.@][\w.@-]*$/);

/** `recap.json` in the app's data folder. Every field is optional. */
const config = z.object({
  /** Other machines with T3 Code, reachable with `ssh <host>` without a password. */
  sshHosts: z
    .array(
      z.union([
        sshHost.transform((ssh) => ({ name: ssh, ssh })),
        z.object({ name: z.string(), ssh: sshHost }),
      ]),
    )
    .default([]),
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
  days: z.array(z.string()),
  finished: z.array(z.string()),
  updatedAt: z.string().optional(),
  completeAt: z.string().optional(),
  force: z.boolean(),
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
  const { days: present, finished, updatedAt, completeAt, force } = request.parse(options.request);
  const { sshHosts, notCovered, model } = await readConfig(userData);
  const now = new Date();
  const week = lastWeek(now);
  const today = dayOf(now);

  const machines = [{ machine: "this Mac" }, ...sshHosts.map(({ name, ssh }) => ({ machine: name, host: ssh }))];
  const missing: string[] = [];
  const failures: string[] = [];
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
      missing.push(machine);
      failures.push(`${machine} (${String(result.reason.message).split("\n")[0]})`);
    }
  });
  if (!covered.length) throw new Error(`No T3 Code chats could be read: ${failures.join("; ")}`);

  // A day is final once the note was written after it ended. With every machine
  // readable again, days written without one are redone.
  const basis = force ? undefined : missing.length ? updatedAt : completeAt;
  const dates = week
    .map(dayOf)
    .filter((date) => date === today || !basis || !present.includes(date) || date >= dayOf(basis));
  const unchanged =
    !!basis && dayOf(basis) === today && dates.length === 1 && threads.every((t) => t.lastAt <= basis);
  if (unchanged) return null;

  // Over the limit, settled threads go first.
  threads.sort((a, b) => Number(a.settled) - Number(b.settled) || b.lastAt.localeCompare(a.lastAt));
  const recent = threads.slice(0, 300);
  const run = { model, signal, runtime: { cwd, packaged } };
  const current = summarizeNow(today, recent, finished, run);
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
    failures.length || notCovered.length
      ? `Not included: ${[...notCovered, ...failures].join("; ")}.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");
  return { at: now.toISOString(), today, now: await current, days, footer: `*${footer}*`, missing };
}

/** Daily recap's main-process handlers on `ext:recap:<method>`. */
export const recapMainExtension = defineMainExtension({
  id: "recap",
  activateMain(ext) {
    let running: Promise<Recap | null> | undefined;
    const logged = async (asked: RecapRequest) => {
      const start = Date.now();
      const took = () => `${Math.round((Date.now() - start) / 1000)}s`;
      ext.log.info("Daily recap started");
      try {
        const recap = await buildRecap({
          request: asked,
          userData: ext.userData,
          cwd: ext.workingDirectory,
          packaged: ext.packaged,
          signal: AbortSignal.timeout(8 * 60_000),
        });
        if (!recap) ext.log.info(`Daily recap: nothing new (${took()})`);
        else
          ext.log.info(
            `Daily recap: wrote ${recap.days.length} day(s) in ${took()}` +
              (recap.missing.length ? `, without ${recap.missing.join(", ")}` : ""),
          );
        return recap;
      } catch (error) {
        ext.log.error(`Daily recap failed after ${took()}`, error);
        throw error;
      }
    };
    const run: RecapApi["run"] = (asked) =>
      (running ??= logged(asked).finally(() => (running = undefined)));
    ext.handle("run", run);
  },
});
