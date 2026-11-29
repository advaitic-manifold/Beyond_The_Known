import { emptyPoints, glow, pushPoint, rgb, segments, starPoints } from '../materials';
import * as THREE from 'three';
import type { LatentDataset, LatentKind } from '../../lib/latent';
import { createViewport, type ViewportOptions } from './viewport';
import { LATENT_COLOR } from '../../lib/latentStyle';

/** Principal-component point cloud inside a reference frame with three labelled axes. */
export function latentScene(container: HTMLElement, dataset: LatentDataset, options: Pick<ViewportOptions, 'motion' | 'onPick'>) {
  const view = createViewport(container, { ...options, distance: 30, autoRotate: true });
  const S = 9;
  const frame: number[] = [];
  for (const a of [-S, S]) for (const b of [-S, S]) frame.push(-S, a, b, S, a, b, a, -S, b, a, S, b, a, b, -S, a, b, S);
  view.scene.add(segments(frame, view.time, '#6a80b4', 0.16));
  view.scene.add(segments([-S, 0, 0, S, 0, 0, 0, -S, 0, 0, S, 0, 0, 0, -S, 0, 0, S], view.time, '#a9b4cc', 0.3));
  const anchors = dataset.points.map((p) => {
    const o = new THREE.Object3D();
    o.position.set(p.position[0] * S, p.position[1] * S, p.position[2] * S);
    view.scene.add(o);
    return { object: o, id: String(p.id) };
  });
  view.setPickables(anchors);
  let cloud: THREE.Points | null = null;
  const selection = glow('#ffffff', 1.8, 0, 1);
  view.scene.add(selection);

  function highlight(kind: LatentKind | 'all') {
    if (cloud) { view.scene.remove(cloud); cloud.geometry.dispose(); (cloud.material as THREE.Material).dispose(); }
    const data = emptyPoints();
    for (const p of dataset.points) {
      const on = kind === 'all' || p.kind === kind;
      pushPoint(data, [p.position[0] * S, p.position[1] * S, p.position[2] * S], rgb(on ? LATENT_COLOR[p.kind] : '#2b3657'), on ? 0.55 : 0.28);
    }
    cloud = starPoints(data, view.time, view.scale);
    view.scene.add(cloud);
    view.requestRender();
  }
  highlight('all');

  return {
    highlight,
    select(id: number | null) {
      const a = id === null ? null : anchors[id];
      (selection.material as THREE.ShaderMaterial).uniforms.uOpacity!.value = a ? 1 : 0;
      if (a) selection.position.copy(a.object.position);
      view.requestRender();
    },
    dispose: view.dispose,
  };
}
