import * as THREE from 'three';
import { clamp } from '../../lib/math';
import { TIER_SETTINGS } from '../../lib/quality';
import { store } from '../../lib/store';
import { disposeTree } from '../materials';

export interface Viewport {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  time: { value: number };
  scale: { value: number };
  setUpdate: (fn: (time: number) => void) => void;
  setPickables: (items: { object: THREE.Object3D; id: string }[]) => void;
  setDistance: (distance: number) => void;
  requestRender: () => void;
  dispose: () => void;
}

export interface ViewportOptions {
  distance: number;
  pitch?: number;
  yaw?: number;
  motion: boolean;
  autoRotate?: boolean;
  onPick?: (id: string) => void;
}

/**
 * A self-contained orbiting view for one instrument. It renders only while on screen,
 * leaves page scrolling alone, and supports pointer and keyboard rotation.
 */
export function createViewport(container: HTMLElement, options: ViewportOptions): Viewport {
  const { tier } = store.get();
  const quality = TIER_SETTINGS[tier === 'off' ? 'low' : tier];
  const renderer = new THREE.WebGLRenderer({ antialias: quality.antialias, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.pixelRatio));
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', '3D view. Use arrow keys to rotate and plus or minus to zoom.');
  canvas.className = 'viewport-canvas';
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 500);
  const time = { value: 0 }, scale = { value: 400 };
  let yaw = options.yaw ?? 0.5, pitch = options.pitch ?? 0.35, distance = options.distance;
  let update: (t: number) => void = () => {};
  let pickables: { object: THREE.Object3D; id: string }[] = [];
  let visible = false, raf = 0, last = 0, interacted = false, disposed = false;

  const draw = () => {
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * distance, Math.sin(pitch) * distance, Math.cos(yaw) * Math.cos(pitch) * distance);
    camera.lookAt(0, 0, 0);
    update(time.value);
    renderer.render(scene, camera);
  };
  const animate = () => options.motion && visible && !document.hidden;
  const loop = (now: number) => {
    raf = 0;
    if (disposed) return;
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (animate()) {
      time.value += dt;
      if (options.autoRotate && !interacted) yaw += dt * 0.07;
    }
    draw();
    if (animate()) raf = requestAnimationFrame(loop);
  };
  const requestRender = () => {
    if (raf || disposed) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  };

  const resize = () => {
    const w = Math.max(1, container.clientWidth), h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the whole subject in frame on narrow screens.
    camera.zoom = Math.min(1, camera.aspect / 1.35);
    camera.updateProjectionMatrix();
    scale.value = (h * renderer.getPixelRatio() * camera.zoom) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    requestRender();
  };

  let drag: { x: number; y: number; moved: number } | null = null;
  const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; canvas.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) };
    yaw -= dx * 0.008;
    pitch = clamp(pitch + dy * 0.006, -1.3, 1.3);
    interacted = true;
    requestRender();
  };
  const up = (e: PointerEvent) => {
    if (drag && drag.moved < 8 && options.onPick) {
      const box = canvas.getBoundingClientRect();
      let best: { id: string; d: number } | null = null;
      for (const p of pickables) {
        const v = p.object.getWorldPosition(new THREE.Vector3()).project(camera);
        if (v.z > 1) continue;
        const d = Math.hypot(((v.x + 1) / 2) * box.width - (e.clientX - box.left), ((1 - v.y) / 2) * box.height - (e.clientY - box.top));
        if (d < 36 && (!best || d < best.d)) best = { id: p.id, d };
      }
      if (best) options.onPick(best.id);
    }
    drag = null;
  };
  const cancel = () => { drag = null; };
  const key = (e: KeyboardEvent) => {
    const step: Record<string, () => void> = {
      ArrowLeft: () => (yaw -= 0.15), ArrowRight: () => (yaw += 0.15),
      ArrowUp: () => (pitch = clamp(pitch + 0.1, -1.3, 1.3)), ArrowDown: () => (pitch = clamp(pitch - 0.1, -1.3, 1.3)),
      '+': () => (distance *= 0.88), '=': () => (distance *= 0.88), '-': () => (distance *= 1.13),
    };
    const action = step[e.key];
    if (!action) return;
    e.preventDefault();
    action();
    distance = clamp(distance, options.distance * 0.4, options.distance * 2.2);
    interacted = true;
    requestRender();
  };

  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', cancel);
  canvas.addEventListener('keydown', key);
  document.addEventListener('visibilitychange', requestRender);
  const resizer = new ResizeObserver(resize);
  resizer.observe(container);
  const watcher = new IntersectionObserver((entries) => { visible = entries.some((e) => e.isIntersecting); if (visible) requestRender(); });
  watcher.observe(container);
  resize();

  return {
    scene, camera, time, scale, requestRender,
    setUpdate: (fn) => { update = fn; requestRender(); },
    setPickables: (items) => { pickables = items; },
    setDistance: (d) => { distance = d; requestRender(); },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(raf);
      resizer.disconnect();
      watcher.disconnect();
      document.removeEventListener('visibilitychange', requestRender);
      disposeTree(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
