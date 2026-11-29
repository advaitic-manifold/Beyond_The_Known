import * as THREE from 'three';
import { glowShader, lineShader, starShader, type ShaderSource } from './shaders/glsl';

/** Raw sRGB components. THREE.Color would convert to linear space, which these shaders do not expect. */
export function rgb(hex: string): THREE.Vector3 {
  const n = parseInt(hex.replace('#', ''), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

export function additive(source: ShaderSource, uniforms: Record<string, THREE.IUniform>, defines: Record<string, number> = {}) {
  return new THREE.ShaderMaterial({
    ...source, uniforms, defines,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

export interface PointData { positions: number[]; colors: number[]; sizes: number[] }

export function pushPoint(d: PointData, p: [number, number, number], c: THREE.Vector3, size: number) {
  d.positions.push(...p); d.colors.push(c.x, c.y, c.z); d.sizes.push(size);
}

export const emptyPoints = (): PointData => ({ positions: [], colors: [], sizes: [] });

export function starPoints(data: PointData, time: THREE.IUniform, scale: THREE.IUniform, opacity = 1) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
  g.setAttribute('aColor', new THREE.Float32BufferAttribute(data.colors, 3));
  g.setAttribute('aSize', new THREE.Float32BufferAttribute(data.sizes, 1));
  g.setAttribute('aPhase', new THREE.Float32BufferAttribute(data.sizes.map((_, i) => (i * 2.399) % 6.283), 1));
  return new THREE.Points(g, additive(starShader, { uTime: time, uScale: scale, uOpacity: { value: opacity } }));
}

function lineMaterial(time: THREE.IUniform, color: string, opacity: number, pulse: number) {
  return additive(lineShader, { uTime: time, uColor: { value: rgb(color) }, uOpacity: { value: opacity }, uPulse: { value: pulse } });
}

/** Independent segments: positions hold pairs of points. */
export function segments(positions: number[], time: THREE.IUniform, color: string, opacity: number, pulse = 0) {
  const g = new THREE.BufferGeometry();
  const count = positions.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(Array.from({ length: count }, (_, i) => (i % 2) + Math.floor(i / 2) * 0.137), 1));
  return new THREE.LineSegments(g, lineMaterial(time, color, opacity, pulse));
}

export function ellipse(rx: number, rz: number, time: THREE.IUniform, color: string, opacity: number, pulse = 0) {
  const steps = 160, positions: number[] = [], t: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    positions.push(Math.cos(a) * rx, 0, Math.sin(a) * rz);
    t.push(i / steps);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1));
  return new THREE.Line(g, lineMaterial(time, color, opacity, pulse));
}

export function glow(color: string, size: number, opacity = 1, spikes = 0) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    additive(glowShader, { uColor: { value: rgb(color) }, uSize: { value: new THREE.Vector2(size, size) }, uOpacity: { value: opacity }, uSpikes: { value: spikes } }),
  );
  mesh.frustumCulled = false;
  return mesh;
}

/** Releases geometries, materials and textures below `root`. */
export function disposeTree(root: THREE.Object3D) {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    mesh.geometry?.dispose();
    const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const m of materials) {
      const map = (m as THREE.ShaderMaterial).uniforms?.uMap?.value as THREE.Texture | undefined;
      map?.dispose();
      m.dispose();
    }
  });
}
