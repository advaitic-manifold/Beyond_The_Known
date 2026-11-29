import { runPipeline, type PipelineParams } from './sentinel/pipeline';
import { buildLatentDataset } from './latent';

export type Job =
  | { kind: 'pipeline'; params: PipelineParams }
  | { kind: 'latent'; seed: number; count: number };

export const runJob = (job: Job) => (job.kind === 'pipeline' ? runPipeline(job.params) : buildLatentDataset(job.seed, job.count));

if (typeof document === 'undefined' && typeof self !== 'undefined') {
  self.onmessage = (event: MessageEvent<{ id: number; job: Job }>) => {
    try { self.postMessage({ id: event.data.id, result: runJob(event.data.job) }); }
    catch (error) { self.postMessage({ id: event.data.id, error: String(error) }); }
  };
}
