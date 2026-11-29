import * as THREE from 'three';
import type { ModelLayer } from '../../lib/architecture';
import { createRng } from '../../lib/rng';
import { ellipse, emptyPoints, glow, pushPoint, rgb, segments, starPoints } from '../materials';
import { plateShader } from '../shaders/glsl';
import { createViewport, type ViewportOptions } from './viewport';

export const LAYER_COLORS: Record<ModelLayer['kind'], string> = {
  input: '#e9e6dc', process: '#7fc8bd', convolution: '#93b4ff', attention: '#e6bd78', fusion: '#e08a72', head: '#e9e6dc',
};

/** Layers drawn left to right: plates for spatial tensors, stars for units, lines for data flow. */
export function architectureScene(container: HTMLElement, layers: ModelLayer[], options: Pick<ViewportOptions, 'motion' | 'onPick'>) {
  const view = createViewport(container, { ...options, distance: 54, yaw: 0.55, pitch: 0.3 });
  const rng = createRng(7);
  const links: number[] = [], data = emptyPoints();
  const pickables: { object: THREE.Object3D; id: string }[] = [];
  const markers = new Map<string, THREE.Object3D>();
  let previous: THREE.Vector3[] = [];
  const white = new THREE.DataTexture(new Uint8Array([60, 90, 160, 255]), 1, 1, THREE.RGBAFormat);
  white.needsUpdate = true;

  layers.forEach((layer, i) => {
    const x = (i - (layers.length - 1) / 2) * 4.6;
    const dims = layer.shape.split(' × ').map(Number);
    // Plate side follows the spatial resolution, thickness follows the channel count.
    const side = dims.length === 3 && Number.isFinite(dims[2]) ? 2.4 + Math.log2(dims[2]!) * 0.9 : 5;
    const slices = dims.length === 3 ? Math.max(1, Math.round(Math.log2(dims[0]! + 1) / 1.6)) : 1;
    for (let k = 0; k < slices; k++) {
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(side, side),
        new THREE.ShaderMaterial({ ...plateShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uMap: { value: white }, uOpacity: { value: 0.34 } } }),
      );
      plate.rotation.y = Math.PI / 2;
      plate.position.x = x + (k - (slices - 1) / 2) * 0.45;
      view.scene.add(plate);
    }
    const color = rgb(LAYER_COLORS[layer.kind]);
    const nodes = Array.from({ length: layer.nodes }, (_, k) => {
      const a = k * 2.39996, r = Math.sqrt((k + 0.5) / layer.nodes) * side * 0.5;
      return new THREE.Vector3(x, Math.sin(a) * r, Math.cos(a) * r);
    });
    for (const n of nodes) {
      pushPoint(data, [n.x, n.y, n.z], color, 0.62);
      for (let j = 0; j < 2 && previous.length; j++) {
        const from = previous[Math.floor(rng() * previous.length)]!;
        links.push(from.x, from.y, from.z, n.x, n.y, n.z);
      }
    }
    // Attention connects tokens to each other, drawn as rings around the block.
    if (layer.kind === 'attention') for (let k = 0; k < 3; k++) {
      const ring = ellipse(side * (0.6 + k * 0.13), side * (0.6 + k * 0.13), view.time, '#e6bd78', 0.22, 0.8);
      ring.rotation.z = Math.PI / 2;
      ring.position.x = x + (k - 1) * 0.7;
      view.scene.add(ring);
    }
    const marker = glow(LAYER_COLORS[layer.kind], side * 1.7, 0);
    marker.position.x = x;
    view.scene.add(marker);
    markers.set(layer.id, marker);
    pickables.push({ object: marker, id: layer.id });
    previous = nodes;
  });
  view.scene.add(segments(links, view.time, '#6685c9', 0.13, 0.7), starPoints(data, view.time, view.scale));
  view.setPickables(pickables);

  return {
    select(id: string) {
      markers.forEach((m, key) => { ((m as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uOpacity!.value = key === id ? 0.55 : 0; });
      view.requestRender();
    },
    dispose: () => { white.dispose(); view.dispose(); },
  };
}
