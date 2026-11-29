import { createWebGpuDust } from './webgpu';
import { createWebGl2Dust } from './webgl2';
import type { DustBackend } from './types';

export type { DustBackend, DustFrame } from './types';

export interface DustOptions {
  count: number;
  seed: number;
  /** Skip WebGPU, for testing or after a lost device. */
  forceWebGl?: boolean;
  onLost: () => void;
}

/** WebGPU compute when the browser provides a working device, otherwise WebGL2. */
export async function createDust(options: DustOptions): Promise<DustBackend | null> {
  const gpu = options.forceWebGl ? null : await createWebGpuDust(options.count, options.seed, options.onLost);
  return gpu ?? createWebGl2Dust(options.count, options.seed, options.onLost);
}
