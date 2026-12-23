import type { CompileRequest, CompileResult } from "@nox/interactive/compile.browser";

export type WorkerRequest = { id: number; request: CompileRequest };
export type WorkerReply = { id: number; result: CompileResult };

let worker: Worker | undefined;
let lastId = 0;
const waiting = new Map<number, { resolve: (result: CompileResult) => void; reject: (error: Error) => void }>();

function startWorker() {
  const started = new Worker(new URL("./compile.worker.ts", import.meta.url), { type: "module" });
  started.onmessage = ({ data }: MessageEvent<WorkerReply>) => {
    waiting.get(data.id)?.resolve(data.result);
    waiting.delete(data.id);
  };
  // The compiler could not load. The next request tries again.
  started.onerror = (event) => {
    started.terminate();
    worker = undefined;
    for (const { reject } of waiting.values())
      reject(new Error(event.message || "The compiler could not load."));
    waiting.clear();
  };
  return started;
}

/** Compiles an interactive note in a worker, so loading Babel and Tailwind doesn't freeze the page. */
export function compile(request: CompileRequest): Promise<CompileResult> {
  worker ??= startWorker();
  const id = ++lastId;
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    worker!.postMessage({ id, request } satisfies WorkerRequest);
  });
}
