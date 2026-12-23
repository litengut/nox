import type { WorkerReply, WorkerRequest } from "./compile";

// Babel reads these while it loads, so they come before its import below.
(globalThis as { process?: unknown }).process ??= { env: {}, cwd: () => "/", platform: "browser", versions: {} };

const compiler = import("@nox/interactive/compile.browser");
// Report a failed load to the page, which waits for an answer.
compiler.catch((error) => setTimeout(() => { throw error; }));

self.onmessage = async ({ data }: MessageEvent<WorkerRequest>) => {
  const { compileInteractive } = await compiler;
  self.postMessage({ id: data.id, result: await compileInteractive(data.request) } satisfies WorkerReply);
};
