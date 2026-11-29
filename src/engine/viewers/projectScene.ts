import * as THREE from 'three';
import type { CosmosContent } from '../cosmos/content';
import { ellipse, glow, rgb } from '../materials';
import { bodyShader } from '../shaders/glsl';
import { createViewport, type ViewportOptions } from './viewport';

/** One planetary system per project: the star is the project, planets are its components. */
export function projectScene(container: HTMLElement, content: CosmosContent, options: Pick<ViewportOptions, 'motion' | 'onPick'>) {
  const view = createViewport(container, { ...options, distance: 62, pitch: 0.75, yaw: 0.2 });
  const moving: { mesh: THREE.Object3D; a: number; speed: number; phase: number }[] = [];
  const stars = new Map<string, { holder: THREE.Group; halo: THREE.Mesh }>();
  const count = content.projects.length;
  const pickables = content.projects.map((project, i) => {
    const holder = new THREE.Group();
    const ring = count === 1 ? 0 : 19;
    const angle = (i / count) * Math.PI * 2 + 0.3;
    holder.position.set(Math.cos(angle) * ring, 0, Math.sin(angle) * ring);
    const color = content.areas.find((a) => a.id === project.areaId)?.color ?? '#e9e6dc';
    const star = glow(color, project.flagship ? 8 : 5.5, 1, 1);
    const halo = glow(color, 16, 0);
    holder.add(star, halo);
    project.components.forEach((_, k) => {
      const a = 2.5 + k * 0.95;
      holder.add(ellipse(a, a, view.time, '#7186b8', 0.22));
      const planet = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 16, 12),
        new THREE.ShaderMaterial({ ...bodyShader, uniforms: { uColor: { value: rgb(k % 2 ? '#8fa6d8' : color) }, uLight: { value: holder.position } } }),
      );
      holder.add(planet);
      moving.push({ mesh: planet, a, speed: 2.2 / Math.pow(a, 1.5), phase: k * 2.1 + i });
    });
    view.scene.add(holder);
    stars.set(project.id, { holder, halo });
    return { object: holder, id: project.id };
  });
  view.setPickables(pickables);
  view.setUpdate((t) => { for (const m of moving) m.mesh.position.set(Math.cos(m.phase + t * m.speed) * m.a, 0, Math.sin(m.phase + t * m.speed) * m.a); });

  return {
    select(id: string) {
      stars.forEach((s, key) => { (s.halo.material as THREE.ShaderMaterial).uniforms.uOpacity!.value = key === id ? 0.45 : 0; });
      view.requestRender();
    },
    dispose: view.dispose,
  };
}
