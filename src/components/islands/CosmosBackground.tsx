import { useEffect, useRef } from 'react';
import { detectTier, FrameGovernor, stepTier, TIER_SETTINGS, type ActiveTier, type QualityPreference, type Tier } from '../../lib/quality';
import { journeyPosition, STATIONS, type SectionMark } from '../../lib/journey';
import { readDeviceCaps } from '../../lib/device';
import { readPreference, store, useStore } from '../../lib/store';
import { href } from '../../lib/url';
import { settings } from '../../data';
import type { CosmosEngine } from '../../engine/cosmos/CosmosEngine';
import type { DustBackend } from '../../gpu/dust';

const stationIndex = (id: string) => Math.max(0, STATIONS.findIndex((s) => s.id === id));

/** Reads where each `[data-station]` section starts on the page. */
function readMarks(): SectionMark[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[data-station]'))
    .map((el) => ({ station: stationIndex(el.dataset.station!), top: el.getBoundingClientRect().top + window.scrollY }))
    .sort((a, b) => a.top - b.top);
}

/** In-page anchors only exist on the home page; elsewhere they lead back to it. */
const pickedLink = (path: string) => {
  if (!path.startsWith('#')) return href(path);
  return document.getElementById(path.slice(1)) ? path : `${href('/')}${path}`;
};

/**
 * Owns the full-screen sky: the Three.js cosmos, the dust simulation, quality
 * adaptation, scroll-driven travel and observatory controls. Everything here is
 * decoration over complete HTML, so every failure path leaves the page usable.
 */
export default function CosmosBackground() {
  const host = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const engineRef = useRef<CosmosEngine | null>(null);
  const tier = useStore((s) => s.tier);
  const motion = useStore((s) => s.motion);
  const preference = useStore((s) => s.preference);
  const observatory = useStore((s) => s.observatory);
  const ready = useStore((s) => s.scene === 'running');

  // Resolve preferences once, then follow changes to the operating system setting.
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const applyMotion = () => {
      const saved = readPreference('motion');
      store.set({ motion: saved ? saved === 'full' : !query.matches });
    };
    const saved = readPreference('quality') as QualityPreference | null;
    store.set({ preference: saved && ['auto', 'off', 'low', 'medium', 'high', 'ultra'].includes(saved) ? saved : 'auto' });
    applyMotion();
    query.addEventListener('change', applyMotion);
    return () => query.removeEventListener('change', applyMotion);
  }, []);

  useEffect(() => {
    const caps = readDeviceCaps();
    const next: Tier = !caps.webgl2 ? 'off' : preference === 'auto' ? detectTier(caps) : preference;
    store.set({ tier: next });
    if (next === 'off') store.set({ scene: 'off', dust: 'off' });
  }, [preference]);

  // Travel: map scroll position to a station index.
  useEffect(() => {
    let marks = readMarks();
    let queued = 0;
    const update = () => {
      queued = 0;
      if (store.get().observatory) return;
      const position = journeyPosition(window.scrollY, marks, window.innerHeight);
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const final = atEnd && marks.length > 1 ? marks[marks.length - 1]!.station : position;
      engineRef.current?.setJourney(final);
      store.set({ station: Math.round(final) });
    };
    const schedule = () => { if (!queued) queued = requestAnimationFrame(update); };
    const remeasure = () => { marks = readMarks(); schedule(); };
    const resizer = new ResizeObserver(remeasure);
    resizer.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', remeasure);
    window.addEventListener('universe:travel', remeasure);
    remeasure();
    return () => {
      resizer.disconnect();
      cancelAnimationFrame(queued);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', remeasure);
      window.removeEventListener('universe:travel', remeasure);
    };
  }, []);

  // Three.js scene. Rebuilt only when the quality tier changes.
  useEffect(() => {
    // Reported here as well: this effect also runs once before detection has finished.
    if (tier === 'off') { store.set({ scene: 'off', fps: 0 }); return; }
    if (!host.current) return;
    const activeTier = tier as ActiveTier;
    let cancelled = false;
    const canvas = document.createElement('canvas');
    canvas.className = 'cosmos-canvas';
    const governor = new FrameGovernor();
    let frames = 0;
    let resize: (() => void) | null = null;
    store.set({ scene: 'loading' });

    const labelPool: HTMLSpanElement[] = [];
    const drawLabels = (engine: CosmosEngine) => {
      const layer = labels.current;
      if (!layer) return;
      const wide = window.innerWidth > 960;
      const left = store.get().observatory ? 0 : window.innerWidth * 0.52;
      // Labels stay out of the reading column and are limited so they never crowd.
      const list = wide ? engine.annotations().filter((m) => m.x > left && m.x < window.innerWidth - 150 && m.y > 90 && m.y < window.innerHeight - 90).slice(0, 8) : [];
      while (labelPool.length < list.length) { const s = document.createElement('span'); s.className = 'sky-label'; layer.appendChild(s); labelPool.push(s); }
      labelPool.forEach((el, i) => {
        const m = list[i];
        el.hidden = !m;
        if (!m) return;
        if (el.textContent !== m.info.title) el.textContent = m.info.title;
        el.style.transform = `translate(${Math.round(m.x + Math.min(m.radius, 60) * 0.7)}px, ${Math.round(m.y - Math.min(m.radius, 60) * 0.7)}px)`;
      });
    };

    const start = async () => {
      try {
        const [{ CosmosEngine }, { cosmosContent }] = await Promise.all([
          import('../../engine/cosmos/CosmosEngine'), import('../../engine/cosmos/content'),
        ]);
        if (cancelled || !host.current) return;
        host.current.prepend(canvas);
        const engine: CosmosEngine = new CosmosEngine(canvas, {
          settings: TIER_SETTINGS[activeTier],
          content: cosmosContent(),
          seed: settings.skySeed,
          motion: store.get().motion,
          onFrame: (ms, camera) => {
            frames++;
            if (frames % 4 === 0 || !store.get().motion) drawLabels(engine);
            const animating = store.get().motion;
            // Ignore the first seconds, when shaders are still compiling.
            const measuring = animating && frames > 120;
            const verdict = measuring ? governor.sample(ms) : null;
            // Zero hides the readout: no frame rate is shown until one has been measured.
            if (frames % 20 === 0 || !animating) store.set({ fps: measuring && frames > 140 ? Math.round(governor.fps) : 0, camera: camera.map((v) => Math.round(v)) as [number, number, number] });
            // Only ever step down automatically, so quality cannot oscillate.
            if (verdict === 'down' && activeTier !== 'low' && store.get().preference === 'auto') store.set({ tier: stepTier(activeTier, -1) });
          },
          onContextLost: () => {
            // Drop the dead canvas so the drawn sky underneath shows again.
            engineRef.current?.dispose();
            engineRef.current = null;
            canvas.remove();
            labelPool.forEach((l) => { l.hidden = true; });
            store.set({ scene: 'failed', fps: 0 });
          },
        });
        engineRef.current = engine;
        resize = () => engine.resize();
        window.addEventListener('resize', resize);
        store.set({ scene: 'running' });
        window.dispatchEvent(new Event('universe:travel'));
        engine.start();
      } catch (error) {
        console.warn('The 3D sky could not start; the page remains fully readable.', error);
        if (!cancelled) { canvas.remove(); store.set({ scene: 'failed' }); }
      }
    };
    // Let the page paint and become interactive before compiling shaders.
    const idle = 'requestIdleCallback' in window;
    const handle = idle ? requestIdleCallback(() => void start(), { timeout: 700 }) : window.setTimeout(() => void start(), 120);

    const visibility = () => { if (document.hidden) engineRef.current?.stop(); else engineRef.current?.start(); };
    document.addEventListener('visibilitychange', visibility);
    return () => {
      cancelled = true;
      if (idle) cancelIdleCallback(handle); else clearTimeout(handle);
      document.removeEventListener('visibilitychange', visibility);
      if (resize) window.removeEventListener('resize', resize);
      engineRef.current?.dispose();
      engineRef.current = null;
      canvas.remove();
      labelPool.forEach((l) => l.remove());
    };
  }, [tier]);

  useEffect(() => { engineRef.current?.setMotion(motion); }, [motion, ready]);

  // Dust simulation: independent of Three.js so that either can work without the other.
  useEffect(() => {
    if (tier === 'off' || !motion || !host.current) { store.set({ dust: 'off' }); return; }
    let cancelled = false;
    let backend: DustBackend | null = null;
    let raf = 0, last = performance.now(), time = 0, mass = 0, travel = 0, previousScroll = window.scrollY;
    const pointer: [number, number] = [0, 0];
    let pointerSeen = -1e9;
    let resize: (() => void) | null = null;
    const move = (e: PointerEvent) => {
      pointer[0] = (e.clientX / window.innerWidth) * 2 - 1;
      pointer[1] = 1 - (e.clientY / window.innerHeight) * 2;
      pointerSeen = performance.now();
      engineRef.current?.setPointer(pointer[0], pointer[1]);
    };
    window.addEventListener('pointermove', move, { passive: true });

    const mount = async (forceWebGl: boolean) => {
      const { createDust } = await import('../../gpu/dust');
      const next = await createDust({
        count: TIER_SETTINGS[tier as ActiveTier].dust,
        seed: settings.skySeed,
        forceWebGl,
        // A lost WebGPU device falls back to WebGL2; a lost WebGL context ends the effect.
        onLost: () => {
          const was = backend?.kind;
          cancelAnimationFrame(raf);
          backend?.destroy(); backend = null;
          if (resize) window.removeEventListener('resize', resize);
          resize = null;
          store.set({ dust: 'off' });
          if (was === 'webgpu' && !cancelled) void mount(true);
        },
      });
      if (cancelled || !next || !host.current) { next?.destroy(); return; }
      backend = next;
      next.canvas.className = 'dust-canvas';
      host.current.insertBefore(next.canvas, labels.current);
      resize = () => next.resize(window.innerWidth, window.innerHeight, Math.min(devicePixelRatio || 1, TIER_SETTINGS[tier as ActiveTier].pixelRatio));
      window.addEventListener('resize', resize);
      resize();
      store.set({ dust: next.kind });
      const loop = (now: number) => {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        if (!document.hidden) {
          time += dt;
          travel += ((window.scrollY - previousScroll) / window.innerHeight) * 0.25;
          previousScroll = window.scrollY;
          mass += ((now - pointerSeen < 2500 ? 1 : 0) - mass) * Math.min(1, dt * 3);
          next.frame({ dt, time, pointer, pointerMass: mass, travel });
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    };
    mount(false).catch((error) => console.warn('Dust effect unavailable.', error));
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      if (resize) window.removeEventListener('resize', resize);
      backend?.destroy();
    };
  }, [tier, motion]);

  // Observatory mode: the sky itself becomes the interface.
  useEffect(() => {
    const element = host.current;
    engineRef.current?.setObservatory(observatory);
    document.documentElement.toggleAttribute('data-observatory', observatory);
    if (!observatory) {
      store.set({ picked: null });
      window.dispatchEvent(new Event('universe:travel'));
      return;
    }
    engineRef.current?.setJourney(store.get().station);
    if (!element) return;
    let drag: { x: number; y: number; moved: number } | null = null;
    const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; element.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) };
      engineRef.current?.orbit(-dx * 0.005, -dy * 0.004);
    };
    const up = (e: PointerEvent) => {
      if (drag && drag.moved < 8) {
        const info = engineRef.current?.pick(e.clientX, e.clientY);
        if (info) store.set({ picked: { ...info, path: info.path && pickedLink(info.path) } });
      }
      drag = null;
    };
    const wheel = (e: WheelEvent) => { e.preventDefault(); engineRef.current?.zoom(Math.exp(e.deltaY * 0.001)); };
    const command = (e: Event) => {
      const { yaw = 0, pitch = 0, zoom = 1 } = (e as CustomEvent<{ yaw?: number; pitch?: number; zoom?: number }>).detail;
      engineRef.current?.orbit(yaw, pitch);
      engineRef.current?.zoom(zoom);
    };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('universe:view', command);
    const unsubscribe = store.subscribe(() => engineRef.current?.setJourney(store.get().station));
    return () => {
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('wheel', wheel);
      window.removeEventListener('universe:view', command);
      unsubscribe();
    };
  }, [observatory, ready]);

  return (
    <div ref={host} className={`cosmos${ready ? ' cosmos--live' : ''}`} aria-hidden="true">
      <div ref={labels} className="sky-labels" />
    </div>
  );
}
