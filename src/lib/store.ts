import { useSyncExternalStore } from 'react';
import type { QualityPreference, Tier } from './quality';

export interface AppState {
  preference: QualityPreference;
  tier: Tier;
  scene: 'waiting' | 'loading' | 'running' | 'off' | 'failed';
  dust: 'webgpu' | 'webgl2' | 'off';
  /** False when the visitor or the operating system asks for reduced motion. */
  motion: boolean;
  station: number;
  fps: number;
  camera: [number, number, number];
  observatory: boolean;
  palette: boolean;
  picked: { id: string; title: string; text: string; path?: string } | null;
}

const initial: AppState = {
  preference: 'auto', tier: 'off', scene: 'waiting', dust: 'off', motion: true,
  station: 0, fps: 0, camera: [0, 0, 0], observatory: false, palette: false, picked: null,
};

let state = initial;
const listeners = new Set<() => void>();

export const store = {
  get: () => state,
  set(patch: Partial<AppState>) {
    if ((Object.keys(patch) as (keyof AppState)[]).every((k) => Object.is(state[k], patch[k]))) return;
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
};

/** The selector must return a primitive or a stored reference. */
export function useStore<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(state), () => selector(initial));
}

export function readPreference(key: string): string | null {
  try { return localStorage.getItem(`universe:${key}`); } catch { return null; }
}

export function savePreference(key: string, value: string) {
  try { localStorage.setItem(`universe:${key}`, value); } catch { /* Storage can be unavailable; the choice then lasts for this page. */ }
}
