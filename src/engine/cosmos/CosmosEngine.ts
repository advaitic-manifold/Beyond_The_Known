import * as THREE from 'three';
import { cameraAt, STATIONS } from '../../lib/journey';
import { clamp, damp } from '../../lib/math';
import type { TierSettings } from '../../lib/quality';
import { disposeTree } from '../materials';
import { backdropShader, lensShader } from '../shaders/glsl';
import type { CosmosContent, PickInfo } from './content';
import { nebulae, starfield, SYSTEM_BUILDERS, type CosmicSystem, type SystemContext } from './systems';

export interface EngineOptions {
  settings: TierSettings;
  content: CosmosContent;
  seed: number;
  motion: boolean;
  onFrame?: (frameMs: number, camera: [number, number, number]) => void;
  onContextLost?: () => void;
}

export interface ScreenMarker { x: number; y: number; radius: number }

export class CosmosEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(46, 1, 0.5, 2000);
  private time = { value: 0 };
  private scale = { value: 500 };
  private systems: CosmicSystem[];
  private clouds: ReturnType<typeof nebulae>;
  private farStars: THREE.Points;
  private backdrop: THREE.Mesh;
  private target: THREE.WebGLRenderTarget | null = null;
  private lensScene = new THREE.Scene();
  private lensCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private lensUniforms = {
    uScene: { value: null as THREE.Texture | null }, uCenter: { value: new THREE.Vector2(0.5, 0.5) },
    uEinstein: { value: 0 }, uAspect: { value: 1 },
  };
  private journey = 0;
  private shown = 0;
  private placed = false;
  private pointer = new THREE.Vector2();
  private parallax = new THREE.Vector2();
  private motion: boolean;
  private observatory = false;
  private view = { yaw: 0, pitch: 0, zoom: 1 };
  private raf = 0;
  private last = 0;
  private running = false;
  private disposed = false;
  private width = 1;
  private height = 1;

  constructor(private canvas: HTMLCanvasElement, private options: EngineOptions) {
    const { settings } = options;
    this.motion = options.motion;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: settings.antialias, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, settings.pixelRatio));

    const ctx: SystemContext = { settings, content: options.content, seed: options.seed, time: this.time, scale: this.scale };
    this.backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({ ...backdropShader, uniforms: { uShift: { value: 0 } }, depthTest: false, depthWrite: false }),
    );
    this.backdrop.frustumCulled = false;
    this.backdrop.renderOrder = -10;
    const stars = starfield(ctx);
    this.farStars = stars.far;
    this.clouds = nebulae(ctx);
    this.systems = SYSTEM_BUILDERS.map((build) => build(ctx));
    this.scene.add(this.backdrop, stars.far, stars.field, ...this.clouds.map((c) => c.mesh), ...this.systems.map((s) => s.group));

    if (settings.lensing) {
      this.target = new THREE.WebGLRenderTarget(1, 1, { samples: settings.antialias ? 4 : 0 });
      this.lensUniforms.uScene.value = this.target.texture;
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...lensShader, uniforms: this.lensUniforms, depthTest: false, depthWrite: false }));
      quad.frustumCulled = false;
      this.lensScene.add(quad);
    }

    canvas.addEventListener('webglcontextlost', this.handleLost);
    this.resize();
  }

  private handleLost = (event: Event) => {
    event.preventDefault();
    this.stop();
    if (!this.disposed) this.options.onContextLost?.();
  };

  resize() {
    const parent = this.canvas.parentElement;
    this.width = Math.max(1, parent?.clientWidth ?? window.innerWidth);
    this.height = Math.max(1, parent?.clientHeight ?? window.innerHeight);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    const ratio = this.renderer.getPixelRatio();
    this.target?.setSize(Math.round(this.width * ratio), Math.round(this.height * ratio));
    this.lensUniforms.uAspect.value = this.camera.aspect;
    this.applyViewOffset();
    // Converts a world-space diameter to pixels at unit distance.
    this.scale.value = (this.height * ratio) / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
    this.requestRender();
  }

  /** Moves the subject beside the text column on wide screens and above it on narrow ones. */
  private applyViewOffset() {
    const w = this.width, h = this.height;
    if (this.observatory) this.camera.clearViewOffset();
    else if (w > 960) this.camera.setViewOffset(w, h, -w * 0.2, 0, w, h);
    else this.camera.setViewOffset(w, h, 0, h * 0.2, w, h);
    this.camera.fov = w / h < 0.75 ? 62 : 46;
    this.camera.updateProjectionMatrix();
  }

  setJourney(position: number) {
    this.journey = clamp(position, 0, STATIONS.length - 1);
    // A newly built engine starts where the reader is, without replaying the journey.
    if (!this.placed) { this.shown = this.journey; this.placed = true; }
    this.requestRender();
  }

  setPointer(x: number, y: number) { this.pointer.set(x, y); }

  setMotion(motion: boolean) {
    this.motion = motion;
    if (motion) this.start();
    else { this.stop(); this.requestRender(); }
  }

  setObservatory(on: boolean) {
    this.observatory = on;
    this.view = { yaw: 0, pitch: 0, zoom: 1 };
    this.applyViewOffset();
    this.requestRender();
  }

  orbit(yaw: number, pitch: number) {
    this.view.yaw += yaw;
    this.view.pitch = clamp(this.view.pitch + pitch, -1.2, 1.2);
    this.requestRender();
  }

  zoom(factor: number) {
    this.view.zoom = clamp(this.view.zoom * factor, 0.35, 2.4);
    this.requestRender();
  }

  /** Nearest object under a pointer position given in CSS pixels. */
  pick(x: number, y: number): PickInfo | null {
    const station = this.systems[Math.round(this.shown)];
    if (!station) return null;
    let best: { info: PickInfo; distance: number } | null = null;
    for (const p of station.pickables) {
      const marker = this.project(p.object, p.radius);
      if (!marker) continue;
      const d = Math.hypot(marker.x - x, marker.y - y);
      if (d <= Math.max(22, marker.radius) && (!best || d < best.distance)) best = { info: p.info, distance: d };
    }
    return best?.info ?? null;
  }

  /** Screen position of a pickable, used to draw annotation rings. */
  markerFor(id: string): ScreenMarker | null {
    const p = this.systems[Math.round(this.shown)]?.pickables.find((x) => x.info.id === id);
    return p ? this.project(p.object, p.radius) : null;
  }

  /** Labels for the station in view; empty while the camera is travelling. */
  annotations(): (ScreenMarker & { info: PickInfo })[] {
    if (Math.abs(this.shown - Math.round(this.shown)) > 0.12) return [];
    return (this.systems[Math.round(this.shown)]?.pickables ?? []).flatMap((p) => {
      const marker = this.project(p.object, p.radius);
      return marker ? [{ ...marker, info: p.info }] : [];
    });
  }

  objects(stationIndex: number): PickInfo[] {
    return this.systems[stationIndex]?.pickables.map((p) => p.info) ?? [];
  }

  private project(object: THREE.Object3D, radius: number): ScreenMarker | null {
    const world = object.getWorldPosition(new THREE.Vector3());
    const distance = world.distanceTo(this.camera.position);
    const v = world.project(this.camera);
    if (v.z > 1) return null;
    const pixelsPerUnit = this.height / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * distance);
    return { x: ((v.x + 1) / 2) * this.width, y: ((1 - v.y) / 2) * this.height, radius: radius * pixelsPerUnit };
  }

  start() {
    if (this.running || this.disposed || !this.motion) { this.requestRender(); return; }
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      const elapsed = now - this.last;
      this.last = now;
      this.frame(Math.min(elapsed, 100) / 1000);
      this.options.onFrame?.(elapsed, [this.camera.position.x, this.camera.position.y, this.camera.position.z]);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** With motion off, draws a single still frame at the current station. */
  requestRender() {
    if (this.running || this.disposed || this.raf) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      this.frame(0);
      this.options.onFrame?.(16.7, [this.camera.position.x, this.camera.position.y, this.camera.position.z]);
    });
  }

  private frame(dt: number) {
    if (this.motion) this.time.value += dt;
    // Reduced motion jumps between stations without a travel animation.
    this.shown = this.motion ? (dt > 0 ? damp(this.shown, this.journey, 3.2, dt) : this.shown) : Math.round(this.journey);
    const pose = cameraAt(this.shown);
    const position = new THREE.Vector3(...pose.position), target = new THREE.Vector3(...pose.target);

    if (this.observatory) {
      const offset = new THREE.Spherical().setFromVector3(position.sub(target));
      offset.theta += this.view.yaw;
      offset.phi = clamp(offset.phi + this.view.pitch, 0.15, Math.PI - 0.15);
      offset.radius *= this.view.zoom;
      position.setFromSpherical(offset).add(target);
    } else if (this.motion) {
      this.parallax.x = damp(this.parallax.x, this.pointer.x, 2.5, dt);
      this.parallax.y = damp(this.parallax.y, this.pointer.y, 2.5, dt);
      position.x += this.parallax.x * 3.5;
      position.y += this.parallax.y * 2.2;
    }
    this.camera.position.copy(position);
    this.camera.lookAt(target);
    this.camera.updateMatrixWorld();
    this.farStars.position.copy(position).multiplyScalar(0.96);
    (this.backdrop.material as THREE.ShaderMaterial).uniforms.uShift!.value = this.shown;

    this.systems.forEach((system, i) => {
      system.group.visible = Math.abs(i - this.shown) < 1.7;
      if (system.group.visible) system.update?.(this.time.value);
    });
    for (const cloud of this.clouds) cloud.mesh.visible = Math.abs(cloud.station - this.shown) < 2.2;

    if (this.target) {
      // The lens sits at the first and last stations and fades out in between.
      const atHome = Math.max(0, 1 - this.shown * 1.6);
      const atEnd = Math.max(0, 1 - (STATIONS.length - 1 - this.shown) * 1.6);
      const anchor = new THREE.Vector3(...STATIONS[atEnd > 0 ? STATIONS.length - 1 : 0]!.origin).project(this.camera);
      this.lensUniforms.uCenter.value.set((anchor.x + 1) / 2, (anchor.y + 1) / 2);
      this.lensUniforms.uEinstein.value = anchor.z < 1 ? 0.085 * atHome + 0.05 * atEnd : 0;
      this.renderer.setRenderTarget(this.target);
      this.renderer.render(this.scene, this.camera);
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.lensScene, this.lensCamera);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    this.disposed = true;
    this.stop();
    this.canvas.removeEventListener('webglcontextlost', this.handleLost);
    disposeTree(this.scene);
    disposeTree(this.lensScene);
    this.target?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
