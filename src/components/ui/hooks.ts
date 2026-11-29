import { useEffect, useRef, useState, type RefObject } from 'react';
import { useStore } from '../../lib/store';

/**
 * True once the element comes close to the viewport, or shortly after the page has
 * loaded. Preparing panels early stops them growing while someone is scrolling past
 * them towards a later section, which would make that jump land in the wrong place.
 */
export function useNearOrIdle(ref: RefObject<Element | null>, margin = '400px'): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || ready) return;
    if (!('IntersectionObserver' in window)) { setReady(true); return; }
    const observer = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) setReady(true); }, { rootMargin: margin });
    observer.observe(element);
    const idle = 'requestIdleCallback' in window;
    const handle = idle ? requestIdleCallback(() => setReady(true), { timeout: 1500 }) : window.setTimeout(() => setReady(true), 600);
    return () => {
      observer.disconnect();
      if (idle) cancelIdleCallback(handle); else clearTimeout(handle);
    };
  }, [ref, ready, margin]);
  return ready;
}

export interface Disposable { dispose: () => void }

/**
 * Mounts a Three.js view into `container` while it is near the screen and 3D is
 * allowed. The view is released again when far away so GPU contexts stay few.
 * `status` lets the caller keep its flat drawing visible until the 3D one exists.
 */
export function useViewer<T extends Disposable>(
  wanted: boolean,
  load: () => Promise<(element: HTMLElement, motion: boolean) => T>,
) {
  const container = useRef<HTMLDivElement>(null);
  const tier = useStore((s) => s.tier);
  const motion = useStore((s) => s.motion);
  const [near, setNear] = useState(false);
  const [view, setView] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const loader = useRef(load);
  loader.current = load;

  useEffect(() => {
    const element = container.current;
    if (!element || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => setNear(entries[entries.length - 1]!.isIntersecting), { rootMargin: '500px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const active = wanted && near && tier !== 'off' && !failed;
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let created: T | null = null;
    loader.current()
      .then((factory) => {
        if (cancelled || !container.current) return;
        created = factory(container.current, motion);
        setView(created);
      })
      .catch((error) => { console.warn('3D view unavailable, showing the flat view.', error); setFailed(true); });
    return () => { cancelled = true; created?.dispose(); setView(null); };
  }, [active, motion]);

  return { container, view, available: tier !== 'off' && !failed };
}
