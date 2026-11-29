export interface DustFrame {
  /** Seconds since the previous frame, already clamped by the caller or here. */
  dt: number;
  time: number;
  /** Pointer in clip space, -1..1 on both axes. */
  pointer: [number, number];
  /** Gravitational strength of the pointer, 0 when it is absent. */
  pointerMass: number;
  /** Accumulated travel along the route; nearer grains shift more. */
  travel: number;
}

export interface DustBackend {
  readonly kind: 'webgpu' | 'webgl2';
  readonly canvas: HTMLCanvasElement;
  resize(width: number, height: number, pixelRatio: number): void;
  frame(frame: DustFrame): void;
  destroy(): void;
}

/** position.xy, velocity.xy, home.xy, depth, tint */
export const FLOATS_PER_GRAIN = 8;
