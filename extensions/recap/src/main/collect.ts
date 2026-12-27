import { execFile } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";

/** A T3 Code thread, cut down to what the recap needs. */
export type ChatThread = {
  id: string;
  machine: string;
  project: string;
  title: string;
  /** Status of the newest run: running, completed, failed, interrupted… */
  status: string;
  settled: boolean;
  snoozedUntil?: string;
  pullRequests: { number: number; url?: string; label: string; mergedDay?: string }[];
  /** The days of the last week with messages, oldest first. */
  days: { date: string; asked: string[]; reply: string }[];
  openSteps: string[];
  lastAt: string;
};

const database = ".t3/userdata/statev2.sqlite";

const pad = (value: number) => String(value).padStart(2, "0");

/** The local calendar day of `date` as `YYYY-MM-DD`. */
export const dayOf = (date: Date | string) => {
  const local = new Date(date);
  return `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(local.getDate())}`;
};

/**
 * Top-level threads with a message since `week`. Only the user's messages and
 * the last reply of each day are read: tool output is large and can hold
 * secrets. `offset` shifts UTC to this machine's time, whatever the host's zone.
 */
const query = (week: string, offset: number) => `
WITH t AS (
  SELECT th.thread_id, th.title, th.payload_json AS payload, p.title AS project
  FROM orchestration_v2_projection_threads th
  LEFT JOIN projection_projects p ON p.project_id = th.project_id
  WHERE th.deleted_at IS NULL
    AND coalesce(json_extract(th.payload_json, '$.lineage.relationshipToParent'), '') <> 'subagent'
    AND EXISTS (SELECT 1 FROM orchestration_v2_projection_messages m
                WHERE m.thread_id = th.thread_id AND m.created_at >= '${week}')
)
SELECT t.thread_id AS id, t.title, t.project,
  json_extract(payload, '$.settledAt') AS settledAt,
  json_extract(payload, '$.settledOverride') AS settledOverride,
  json_extract(payload, '$.snoozedUntil') AS snoozedUntil,
  json_extract(payload, '$.pullRequests') AS pullRequests,
  (SELECT status FROM orchestration_v2_projection_runs r
    WHERE r.thread_id = t.thread_id AND r.status NOT IN ('cancelled', 'rolled_back')
    ORDER BY ordinal DESC LIMIT 1) AS status,
  (SELECT max(created_at) FROM orchestration_v2_projection_messages m
    WHERE m.thread_id = t.thread_id) AS lastAt,
  (SELECT json_group_array(json_object('at', at, 'text', text)) FROM (
    SELECT created_at AS at, substr(json_extract(payload_json, '$.text'), 1, 500) AS text
    FROM orchestration_v2_projection_messages m
    WHERE m.thread_id = t.thread_id AND role = 'user' AND created_at >= '${week}'
      AND json_extract(payload_json, '$.createdBy') = 'user'
    ORDER BY created_at DESC LIMIT 30)) AS asked,
  (SELECT json_group_array(json_object('date', date, 'text', text)) FROM (
    SELECT date(created_at, '${offset} minutes') AS date,
      json_extract(payload_json, '$.text') AS text, max(created_at)
    FROM orchestration_v2_projection_messages m
    WHERE m.thread_id = t.thread_id AND role = 'assistant' AND created_at >= '${week}'
    GROUP BY date)) AS replies,
  (SELECT payload_json FROM orchestration_v2_projection_plans pl
    WHERE pl.thread_id = t.thread_id AND kind = 'todo_list' ORDER BY rowid DESC LIMIT 1) AS plan
FROM t;`;

type Row = Record<
  | "id"
  | "title"
  | "project"
  | "settledAt"
  | "settledOverride"
  | "snoozedUntil"
  | "pullRequests"
  | "status"
  | "lastAt"
  | "asked"
  | "replies"
  | "plan",
  string | null
>;

/** Runs `sql` with the sqlite3 command line, here or on `host` over SSH. */
function sqlite(sql: string, host: string | undefined, signal: AbortSignal): Promise<Row[]> {
  const [command, args] = host
    ? [
        "ssh",
        ["-o", "BatchMode=yes", "-o", "ConnectTimeout=6", "--", host, "sqlite3", "-readonly", "-json", database],
      ]
    : ["sqlite3", ["-readonly", "-json", join(homedir(), database)]];
  return new Promise((resolve, reject) => {
    const child = execFile(
      command as string,
      args as string[],
      { signal, maxBuffer: 64 * 1024 * 1024, timeout: 60_000 },
      (error, stdout, stderr) => {
        if (error) reject(new Error(stderr.trim() || error.message));
        else resolve(stdout.trim() ? (JSON.parse(stdout) as Row[]) : []);
      },
    );
    child.stdin?.end(sql);
  });
}

const parse = <T>(json: string | null, fallback: T): T => (json ? (JSON.parse(json) as T) : fallback);

/** Keeps the start and the end of a long reply; outcomes are usually in one of them. */
const clip = (text: string) =>
  text.length <= 1200 ? text : `${text.slice(0, 400)}\n…\n${text.slice(-800)}`;

/** The threads of one machine with a message since `week`. */
export async function collectThreads(options: {
  machine: string;
  host?: string;
  week: Date;
  signal: AbortSignal;
}): Promise<ChatThread[]> {
  const { machine, host, week, signal } = options;
  const offset = -new Date().getTimezoneOffset();
  const rows = await sqlite(query(week.toISOString(), offset), host, signal);
  return rows.map((row) => {
    const days = new Map<string, { date: string; asked: string[]; reply: string }>();
    const day = (date: string) => {
      const entry = days.get(date) ?? { date, asked: [], reply: "" };
      days.set(date, entry);
      return entry;
    };
    for (const { at, text } of parse<{ at: string; text: string }[]>(row.asked, []).reverse())
      day(dayOf(at)).asked.push(text);
    for (const { date, text } of parse<{ date: string; text: string | null }[]>(row.replies, []))
      day(date).reply = clip(text ?? "");
    const pullRequests = parse<
      { number: number; url?: string; snapshot?: { state?: string; title?: string; mergedAt?: string | null } }[]
    >(row.pullRequests, []);
    const plan = parse<{ steps?: { text?: string; status?: string }[] }>(row.plan, {});
    return {
      id: row.id ?? "",
      machine,
      project: row.project ?? "",
      title: row.title ?? "",
      status: row.status ?? "idle",
      settled:
        row.settledOverride === "settled" || (!!row.settledAt && row.settledOverride !== "active"),
      ...(row.snoozedUntil && { snoozedUntil: row.snoozedUntil }),
      pullRequests: pullRequests.map(({ number, url, snapshot }) => ({
        number,
        ...(url && { url }),
        label: `#${number} ${snapshot?.state ?? "unknown"} ${snapshot?.title ?? ""}`,
        ...(snapshot?.mergedAt && { mergedDay: dayOf(snapshot.mergedAt) }),
      })),
      days: [...days.values()].sort((a, b) => a.date.localeCompare(b.date)),
      openSteps: (plan.steps ?? [])
        .filter((step) => step.status !== "completed")
        .flatMap((step) => (step.text ? [step.text] : [])),
      lastAt: row.lastAt ?? "",
    };
  });
}
