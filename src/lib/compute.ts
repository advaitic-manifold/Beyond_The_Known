import type { PipelineParams, PipelineResult } from './sentinel/pipeline';
import type { LatentDataset } from './latent';
import { runJob, type Job } from './compute.worker';

type Pending = { job: Job; resolve: (v: unknown) => void; reject: (e: Error) => void };
const pending = new Map<number, Pending>();
let worker: Worker | null | undefined;
let sequence = 0;

/** If the worker cannot start or crashes, queued and later jobs run on the main thread. */
function abandonWorker() {
  worker?.terminate();
  worker = null;
  for (const [id, p] of pending) { pending.delete(id); runLocal(p); }
}

function runLocal(p: Pending) {
  setTimeout(() => {
    try { p.resolve(runJob(p.job)); } catch (e) { p.reject(e as Error); }
  }, 0);
}

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = new Worker(new URL('./compute.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<{ id: number; result?: unknown; error?: string }>) => {
      const p = pending.get(event.data.id);
      if (!p) return;
      pending.delete(event.data.id);
      if (event.data.error) p.reject(new Error(event.data.error)); else p.resolve(event.data.result);
    };
    worker.onerror = abandonWorker;
  } catch { worker = null; }
  return worker;
}

function submit<T>(job: Job): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const entry: Pending = { job, resolve: resolve as (v: unknown) => void, reject };
    const w = getWorker();
    if (!w) return runLocal(entry);
    const id = ++sequence;
    pending.set(id, entry);
    w.postMessage({ id, job });
  });
}

export const computePipeline = (params: PipelineParams) => submit<PipelineResult>({ kind: 'pipeline', params });
export const computeLatent = (seed: number, count: number) => submit<LatentDataset>({ kind: 'latent', seed, count });
