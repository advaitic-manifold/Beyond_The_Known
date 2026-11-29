import { WGSL_COMPUTE, WGSL_RENDER } from './shaders';
import { seedGrains } from './seed';
import { createFrameGate } from './gate';
import type { DustBackend, DustFrame } from './types';

/** Resolves to null whenever WebGPU cannot be used, so the caller can fall back. */
export async function createWebGpuDust(count: number, seed: number, onLost: () => void): Promise<DustBackend | null> {
  if (typeof navigator === 'undefined' || !navigator.gpu) return null;
  let device: GPUDevice | null = null;
  try {
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'low-power' });
    if (!adapter) return null;
    device = await adapter.requestDevice();
    const gpu = device;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgpu');
    if (!context) { gpu.destroy(); return null; }
    const format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({ device: gpu, format, alphaMode: 'premultiplied' });

    // Any shader or pipeline error must surface here and not as a silent blank layer.
    gpu.pushErrorScope('validation');
    const grains = seedGrains(count, seed);
    const storage = gpu.createBuffer({ size: grains.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    gpu.queue.writeBuffer(storage, 0, grains);
    const uniforms = gpu.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });

    const compute = await gpu.createComputePipelineAsync({
      layout: 'auto', compute: { module: gpu.createShaderModule({ code: WGSL_COMPUTE }), entryPoint: 'main' },
    });
    const renderModule = gpu.createShaderModule({ code: WGSL_RENDER });
    const blend: GPUBlendComponent = { srcFactor: 'one', dstFactor: 'one', operation: 'add' };
    const render = await gpu.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module: renderModule, entryPoint: 'vertex' },
      fragment: { module: renderModule, entryPoint: 'fragment', targets: [{ format, blend: { color: blend, alpha: blend } }] },
      primitive: { topology: 'triangle-list' },
    });
    const entries = [{ binding: 0, resource: { buffer: uniforms } }, { binding: 1, resource: { buffer: storage } }];
    const computeGroup = gpu.createBindGroup({ layout: compute.getBindGroupLayout(0), entries });
    const renderGroup = gpu.createBindGroup({ layout: render.getBindGroupLayout(0), entries });
    const problem = await gpu.popErrorScope();
    if (problem) { console.warn(`WebGPU dust disabled: ${problem.message}`); gpu.destroy(); return null; }

    let destroyed = false;
    void gpu.lost.then(() => { if (!destroyed) onLost(); });
    const params = new Float32Array(8);
    const gate = createFrameGate(2, () => gpu.queue.onSubmittedWorkDone());

    return {
      kind: 'webgpu',
      canvas,
      resize(width, height, pixelRatio) {
        canvas.width = Math.max(1, Math.round(width * pixelRatio));
        canvas.height = Math.max(1, Math.round(height * pixelRatio));
        // Grain size is specified in CSS pixels.
        params[2] = Math.max(1, width); params[3] = Math.max(1, height);
      },
      frame(f: DustFrame) {
        if (destroyed || !gate.open()) return;
        params[0] = f.pointer[0]; params[1] = f.pointer[1];
        params[4] = Math.min(f.dt, 0.05); params[5] = f.time; params[6] = f.pointerMass; params[7] = f.travel;
        gpu.queue.writeBuffer(uniforms, 0, params);
        const encoder = gpu.createCommandEncoder();
        const cp = encoder.beginComputePass();
        cp.setPipeline(compute); cp.setBindGroup(0, computeGroup);
        cp.dispatchWorkgroups(Math.ceil(count / 64));
        cp.end();
        const rp = encoder.beginRenderPass({
          colorAttachments: [{ view: context.getCurrentTexture().createView(), clearValue: [0, 0, 0, 0], loadOp: 'clear', storeOp: 'store' }],
        });
        rp.setPipeline(render); rp.setBindGroup(0, renderGroup);
        rp.draw(6, count);
        rp.end();
        gpu.queue.submit([encoder.finish()]);
        gate.submitted();
      },
      destroy() { destroyed = true; storage.destroy(); uniforms.destroy(); gpu.destroy(); canvas.remove(); },
    };
  } catch (error) {
    console.warn('WebGPU unavailable, using WebGL2.', error);
    device?.destroy();
    return null;
  }
}
