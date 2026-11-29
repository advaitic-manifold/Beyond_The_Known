import { GLSL_RENDER_FRAGMENT, GLSL_RENDER_VERTEX, GLSL_UPDATE_FRAGMENT, GLSL_UPDATE_VERTEX } from './shaders';
import { seedGrains } from './seed';
import { FLOATS_PER_GRAIN, type DustBackend, type DustFrame } from './types';

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string, varyings?: string[]) {
  const p = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(p, shader);
    gl.deleteShader(shader);
  }
  if (varyings) gl.transformFeedbackVaryings(p, varyings, gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`Dust shader failed to link: ${gl.getProgramInfoLog(p)}`);
  return p;
}

/** Transform-feedback version of the compute simulation. */
export function createWebGl2Dust(count: number, seed: number, onLost: () => void): DustBackend | null {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  try {
    const update = program(gl, GLSL_UPDATE_VERTEX, GLSL_UPDATE_FRAGMENT, ['vPos', 'vVel', 'vHome', 'vMeta']);
    const render = program(gl, GLSL_RENDER_VERTEX, GLSL_RENDER_FRAGMENT);
    const grains = seedGrains(count, seed);
    const stride = FLOATS_PER_GRAIN * 4;
    const buffers = [0, 1].map(() => {
      const b = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, grains, gl.DYNAMIC_COPY);
      return b;
    });
    const arrays = buffers.map((b) => {
      const vao = gl.createVertexArray()!;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      [0, 1, 2, 3].forEach((i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 2, gl.FLOAT, false, stride, i * 8); });
      return vao;
    });
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    const feedback = gl.createTransformFeedback()!;
    const u = (p: WebGLProgram, name: string) => gl.getUniformLocation(p, name);
    const loc = {
      pointer: u(update, 'uPointer'), viewport: u(update, 'uViewport'), dt: u(update, 'uDt'), time: u(update, 'uTime'),
      mass: u(update, 'uMass'), travel: u(update, 'uTravel'), renderTravel: u(render, 'uTravel'), ratio: u(render, 'uPixelRatio'),
    };
    let read = 0, width = 1, height = 1, ratio = 1, destroyed = false;
    const lost = (e: Event) => { e.preventDefault(); if (!destroyed) onLost(); };
    canvas.addEventListener('webglcontextlost', lost);

    return {
      kind: 'webgl2',
      canvas,
      resize(w, h, pixelRatio) {
        width = Math.max(1, w); height = Math.max(1, h); ratio = pixelRatio;
        canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      },
      frame(f: DustFrame) {
        if (destroyed || gl.isContextLost()) return;
        const write = 1 - read;
        gl.useProgram(update);
        gl.uniform2f(loc.pointer, f.pointer[0], f.pointer[1]);
        gl.uniform2f(loc.viewport, width, height);
        gl.uniform1f(loc.dt, Math.min(f.dt, 0.05));
        gl.uniform1f(loc.time, f.time);
        gl.uniform1f(loc.mass, f.pointerMass);
        gl.uniform1f(loc.travel, f.travel);
        gl.bindVertexArray(arrays[read]!);
        gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, feedback);
        gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, buffers[write]!);
        gl.enable(gl.RASTERIZER_DISCARD);
        gl.beginTransformFeedback(gl.POINTS);
        gl.drawArrays(gl.POINTS, 0, count);
        gl.endTransformFeedback();
        gl.disable(gl.RASTERIZER_DISCARD);
        gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
        gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);

        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.useProgram(render);
        gl.uniform1f(loc.renderTravel, f.travel);
        gl.uniform1f(loc.ratio, ratio);
        gl.bindVertexArray(arrays[write]!);
        gl.drawArrays(gl.POINTS, 0, count);
        gl.bindVertexArray(null);
        read = write;
      },
      destroy() {
        destroyed = true;
        canvas.removeEventListener('webglcontextlost', lost);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        canvas.remove();
      },
    };
  } catch (error) {
    console.warn(error);
    return null;
  }
}
