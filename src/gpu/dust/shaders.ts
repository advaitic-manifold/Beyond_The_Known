/**
 * The same dynamics in WGSL and GLSL: each grain is held to its home position by a
 * weak spring, damped, and attracted by a softened point mass at the pointer, with a
 * tangential term so grains circle the mass instead of piling onto it.
 */
export const WGSL_COMPUTE = /* wgsl */ `
struct Grain { pos: vec2f, vel: vec2f, home: vec2f, depth: f32, tint: f32 }
struct Params { pointer: vec2f, viewport: vec2f, dt: f32, time: f32, mass: f32, travel: f32 }

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var<storage, read_write> grains: array<Grain>;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= arrayLength(&grains)) { return; }
  var g = grains[i];
  let aspect = vec2f(params.viewport.x / max(params.viewport.y, 1.0), 1.0);
  let shift = vec2f(0.0, fract((g.pos.y + params.travel * g.depth * 0.35 + 1.2) / 2.4) * 2.4 - 1.2);
  let apparent = vec2f(g.pos.x, shift.y);
  let toMass = (params.pointer - apparent) * aspect;
  let r2 = dot(toMass, toMass) + 0.02;
  let pull = toMass * (params.mass * 0.07 / (r2 * sqrt(r2))) * exp(-r2 * 5.0);
  let swirl = vec2f(-pull.y, pull.x) * 1.4;
  let wander = vec2f(sin(params.time * 0.11 + g.tint * 40.0), cos(params.time * 0.13 + g.tint * 60.0)) * 0.006;
  let accel = (g.home - g.pos) * 0.9 + (pull + swirl) / aspect + wander;
  g.vel = (g.vel + accel * params.dt) * exp(-1.1 * params.dt);
  g.pos = g.pos + g.vel * params.dt;
  grains[i] = g;
}
`;

export const WGSL_RENDER = /* wgsl */ `
struct Grain { pos: vec2f, vel: vec2f, home: vec2f, depth: f32, tint: f32 }
struct Params { pointer: vec2f, viewport: vec2f, dt: f32, time: f32, mass: f32, travel: f32 }

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var<storage, read> grains: array<Grain>;

struct Out { @builtin(position) clip: vec4f, @location(0) uv: vec2f, @location(1) color: vec4f }

@vertex
fn vertex(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> Out {
  var corners = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0));
  let g = grains[i];
  let c = corners[v];
  let y = fract((g.pos.y + params.travel * g.depth * 0.35 + 1.2) / 2.4) * 2.4 - 1.2;
  let pixels = 1.0 + g.depth * g.depth * 2.2;
  var out: Out;
  out.clip = vec4f(vec2f(g.pos.x, y) + c * pixels / params.viewport, 0.0, 1.0);
  out.uv = c;
  let tint = mix(vec3f(0.55, 0.68, 1.0), vec3f(0.95, 0.80, 0.58), step(0.72, g.tint));
  let speed = clamp(length(g.vel) * 3.0, 0.0, 1.0);
  out.color = vec4f(mix(tint, vec3f(1.0), speed * 0.5), 0.12 + g.depth * 0.36 + speed * 0.3);
  return out;
}

@fragment
fn fragment(in: Out) -> @location(0) vec4f {
  let a = max(0.0, 1.0 - dot(in.uv, in.uv)) * in.color.a;
  return vec4f(in.color.rgb * a, a);
}
`;

export const GLSL_UPDATE_VERTEX = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aVel;
layout(location = 2) in vec2 aHome;
layout(location = 3) in vec2 aMeta;
uniform vec2 uPointer;
uniform vec2 uViewport;
uniform float uDt;
uniform float uTime;
uniform float uMass;
uniform float uTravel;
out vec2 vPos;
out vec2 vVel;
out vec2 vHome;
out vec2 vMeta;
void main() {
  vec2 aspect = vec2(uViewport.x / max(uViewport.y, 1.0), 1.0);
  float y = fract((aPos.y + uTravel * aMeta.x * 0.35 + 1.2) / 2.4) * 2.4 - 1.2;
  vec2 toMass = (uPointer - vec2(aPos.x, y)) * aspect;
  float r2 = dot(toMass, toMass) + 0.02;
  vec2 pull = toMass * (uMass * 0.07 / (r2 * sqrt(r2))) * exp(-r2 * 5.0);
  vec2 swirl = vec2(-pull.y, pull.x) * 1.4;
  vec2 wander = vec2(sin(uTime * 0.11 + aMeta.y * 40.0), cos(uTime * 0.13 + aMeta.y * 60.0)) * 0.006;
  vec2 accel = (aHome - aPos) * 0.9 + (pull + swirl) / aspect + wander;
  vVel = (aVel + accel * uDt) * exp(-1.1 * uDt);
  vPos = aPos + vVel * uDt;
  vHome = aHome;
  vMeta = aMeta;
}
`;

export const GLSL_UPDATE_FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
out vec4 unused;
void main() { unused = vec4(0.0); }
`;

export const GLSL_RENDER_VERTEX = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aVel;
layout(location = 3) in vec2 aMeta;
uniform float uTravel;
uniform float uPixelRatio;
out vec4 vColor;
void main() {
  float y = fract((aPos.y + uTravel * aMeta.x * 0.35 + 1.2) / 2.4) * 2.4 - 1.2;
  gl_Position = vec4(aPos.x, y, 0.0, 1.0);
  gl_PointSize = (1.0 + aMeta.x * aMeta.x * 2.2) * uPixelRatio;
  vec3 tint = mix(vec3(0.55, 0.68, 1.0), vec3(0.95, 0.80, 0.58), step(0.72, aMeta.y));
  float speed = clamp(length(aVel) * 3.0, 0.0, 1.0);
  vColor = vec4(mix(tint, vec3(1.0), speed * 0.5), 0.12 + aMeta.x * 0.36 + speed * 0.3);
}
`;

export const GLSL_RENDER_FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
in vec4 vColor;
out vec4 color;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float a = max(0.0, 1.0 - dot(p, p)) * vColor.a;
  color = vec4(vColor.rgb * a, a);
}
`;
