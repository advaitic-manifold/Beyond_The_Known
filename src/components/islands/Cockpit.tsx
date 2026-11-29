import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { savePreference, store, useStore } from '../../lib/store';
import { STATIONS } from '../../lib/journey';
import { rankItems } from '../../lib/search';
import { href } from '../../lib/url';
import { site } from '../../data';
import type { QualityPreference } from '../../lib/quality';

interface Command { id: string; title: string; group: string; keywords?: string; disabled?: boolean; run: () => void }

/** Sections live on the home page; elsewhere the link returns there. */
function goToSection(id: string) {
  const target = document.getElementById(id);
  if (target) {
    target.scrollIntoView({ behavior: store.get().motion ? 'smooth' : 'auto' });
    history.replaceState(null, '', `#${id}`);
    target.focus({ preventScroll: true });
  } else window.location.assign(`${href('/')}#${id}`);
}

const setQuality = (q: QualityPreference) => { savePreference('quality', q); store.set({ preference: q }); };
const setMotion = (full: boolean) => { savePreference('motion', full ? 'full' : 'reduce'); store.set({ motion: full }); };

function useDialog(open: boolean) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return ref;
}

function Palette({ commands }: { commands: Command[] }) {
  const open = useStore((s) => s.palette);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const dialog = useDialog(open);
  const input = useRef<HTMLInputElement>(null);
  const results = useMemo(() => rankItems(commands.filter((c) => !c.disabled), query, (c) => `${c.title} ${c.keywords ?? ''}`), [commands, query]);
  const active = Math.min(index, Math.max(0, results.length - 1));

  useEffect(() => { if (open) { setQuery(''); setIndex(0); input.current?.focus(); } }, [open]);
  useEffect(() => { document.getElementById(`command-${results[active]?.id}`)?.scrollIntoView({ block: 'nearest' }); }, [active, results]);

  const run = (command: Command | undefined) => {
    if (!command) return;
    dialog.current?.close();
    store.set({ palette: false });
    // Wait for the dialog to release focus before moving it.
    setTimeout(command.run, 0);
  };
  const key = (e: ReactKeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((active + 1) % Math.max(1, results.length)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((active - 1 + results.length) % Math.max(1, results.length)); }
    if (e.key === 'Enter') { e.preventDefault(); run(results[active]); }
  };

  return (
    <dialog ref={dialog} className="palette" aria-label="Command palette" onClose={() => store.set({ palette: false })}
      onClick={(e) => { if (e.target === e.currentTarget) store.set({ palette: false }); }}>
      <div className="palette__body">
        <input ref={input} type="text" value={query} placeholder="Search sections, projects and actions"
          role="combobox" aria-expanded="true" aria-controls="command-list" aria-label="Search commands"
          aria-activedescendant={results[active] ? `command-${results[active]!.id}` : undefined}
          autoComplete="off" spellCheck={false}
          onChange={(e) => { setQuery(e.target.value); setIndex(0); }} onKeyDown={key} />
        <ul id="command-list" role="listbox" aria-label="Commands">
          {results.map((c, i) => (
            <li key={c.id} id={`command-${c.id}`} role="option" aria-selected={i === active}
              onPointerMove={() => setIndex(i)} onClick={() => run(c)}>
              <span>{c.title}</span><small>{c.group}</small>
            </li>
          ))}
        </ul>
        {results.length === 0 && <p role="status" className="palette__empty">No match. Try a section name or “quality”.</p>}
        <p className="palette__hint">Arrow keys to move, Enter to select, Escape to close.</p>
      </div>
    </dialog>
  );
}

function Settings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useDialog(open);
  const preference = useStore((s) => s.preference);
  const tier = useStore((s) => s.tier);
  const motion = useStore((s) => s.motion);
  const scene = useStore((s) => s.scene);
  const dust = useStore((s) => s.dust);
  const status = scene === 'running' ? 'The 3D sky is running.' : scene === 'failed' ? '3D could not start on this device. All content is still available.' : scene === 'off' ? '3D is off.' : 'The 3D sky is starting.';
  return (
    <dialog ref={dialog} className="settings" aria-labelledby="settings-title" onClose={onClose}>
      <h2 id="settings-title">Display settings</h2>
      <label htmlFor="quality">Rendering quality</label>
      <select id="quality" value={preference} onChange={(e) => setQuality(e.target.value as QualityPreference)}>
        <option value="auto">Automatic</option><option value="ultra">Ultra</option><option value="high">High</option>
        <option value="medium">Medium</option><option value="low">Low</option><option value="off">3D off</option>
      </select>
      <label className="check">
        <input type="checkbox" checked={motion} onChange={(e) => setMotion(e.target.checked)} />
        Animate travel and orbits
      </label>
      <p>{status} Active quality: {tier}. Dust: {dust === 'webgpu' ? 'WebGPU compute' : dust === 'webgl2' ? 'WebGL2' : 'off'}.</p>
      <button type="button" className="button" onClick={() => dialog.current?.close()}>Done</button>
    </dialog>
  );
}

function Observatory() {
  const on = useStore((s) => s.observatory);
  const station = useStore((s) => s.station);
  const picked = useStore((s) => s.picked);
  const scene = useStore((s) => s.scene);
  const exit = useRef<HTMLButtonElement>(null);
  const current = STATIONS[station]!;

  useEffect(() => {
    if (!on) return;
    const returnTo = document.activeElement as HTMLElement | null;
    const main = document.getElementById('content');
    const header = document.querySelector('.site-header');
    main?.setAttribute('inert', ''); header?.setAttribute('inert', '');
    exit.current?.focus();
    const view = (detail: object) => window.dispatchEvent(new CustomEvent('universe:view', { detail }));
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') store.set({ observatory: false });
      // The station list keeps its own arrow-key behaviour.
      else if (e.target instanceof HTMLSelectElement) return;
      const actions: Record<string, () => void> = {
        ArrowLeft: () => view({ yaw: 0.14 }), ArrowRight: () => view({ yaw: -0.14 }),
        ArrowUp: () => view({ pitch: -0.1 }), ArrowDown: () => view({ pitch: 0.1 }),
        '+': () => view({ zoom: 0.88 }), '=': () => view({ zoom: 0.88 }), '-': () => view({ zoom: 1.13 }),
        '[': () => store.set({ station: Math.max(0, store.get().station - 1), picked: null }),
        ']': () => store.set({ station: Math.min(STATIONS.length - 1, store.get().station + 1), picked: null }),
      };
      if (actions[e.key]) { e.preventDefault(); actions[e.key]!(); }
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      main?.removeAttribute('inert'); header?.removeAttribute('inert');
      returnTo?.focus({ preventScroll: true });
    };
  }, [on]);

  if (!on) return null;
  const go = (i: number) => store.set({ station: i, picked: null });
  return (
    <section className="observatory" aria-label="Observatory mode">
      <div className="observatory__head">
        <div aria-live="polite">
          <h2>{current.label}</h2>
          <p>{current.note}</p>
        </div>
        <button ref={exit} type="button" className="button" onClick={() => store.set({ observatory: false })}>Leave observatory</button>
      </div>
      {scene !== 'running' && <p className="notice">The 3D sky is not running. Turn it on in display settings to explore.</p>}
      {picked && (
        <div className="observatory__object" aria-live="polite">
          <h3>{picked.title}</h3>
          <p>{picked.text}</p>
          {picked.path && <a href={picked.path} onClick={() => store.set({ observatory: false })}>Open in the written pages</a>}
        </div>
      )}
      <div className="observatory__controls">
        <button type="button" onClick={() => go(Math.max(0, station - 1))} disabled={station === 0}>Previous</button>
        <label>
          <span className="sr-only">Station</span>
          <select value={station} onChange={(e) => go(Number(e.target.value))}>
            {STATIONS.map((s, i) => <option key={s.id} value={i}>{s.label}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => go(Math.min(STATIONS.length - 1, station + 1))} disabled={station === STATIONS.length - 1}>Next</button>
        <button type="button" aria-label="Zoom in" onClick={() => window.dispatchEvent(new CustomEvent('universe:view', { detail: { zoom: 0.82 } }))}>+</button>
        <button type="button" aria-label="Zoom out" onClick={() => window.dispatchEvent(new CustomEvent('universe:view', { detail: { zoom: 1.22 } }))}>−</button>
        <p>Drag to orbit, scroll to zoom, select an object. Keys: arrows, + and −, [ and ], Escape.</p>
      </div>
    </section>
  );
}

function Hud() {
  const station = useStore((s) => s.station);
  const camera = useStore((s) => s.camera);
  const scene = useStore((s) => s.scene);
  const dust = useStore((s) => s.dust);
  const tier = useStore((s) => s.tier);
  const fps = useStore((s) => s.fps);
  if (scene !== 'running') return null;
  return (
    <dl className="hud" aria-hidden="true">
      <div><dt>Station</dt><dd>{STATIONS[station]!.label}</dd></div>
      <div><dt>Scene position</dt><dd>{camera.join(', ')}</dd></div>
      <div><dt>Renderer</dt><dd>WebGL2{dust === 'webgpu' ? ' with WebGPU dust' : ''}</dd></div>
      <div><dt>Quality</dt><dd>{tier}{fps ? `, ${fps} fps` : ''}</dd></div>
    </dl>
  );
}

function Rail() {
  const station = useStore((s) => s.station);
  return (
    <nav className="rail" aria-label="Journey">
      <ol>
        {STATIONS.map((s, i) => (
          <li key={s.id}>
            <a href={`${href('/')}#${s.id}`} aria-current={i === station ? 'location' : undefined}
              onClick={(e) => { if (document.getElementById(s.id)) { e.preventDefault(); goToSection(s.id); } }}>
              <span>{s.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Header tools, command palette, display settings, observatory mode and the HUD. */
export default function Cockpit() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mac, setMac] = useState(false);
  const observatory = useStore((s) => s.observatory);
  const scene = useStore((s) => s.scene);

  const commands = useMemo<Command[]>(() => [
    ...STATIONS.map((s): Command => ({ id: `go-${s.id}`, title: s.label, group: 'Section', run: () => goToSection(s.id) })),
    { id: 'page-sentinel', title: 'Cosmic Sentinel laboratory', group: 'Page', keywords: 'anomaly astronomy pipeline', run: () => window.location.assign(href('/research/cosmic-sentinel/')) },
    { id: 'page-publications', title: 'All publications', group: 'Page', run: () => window.location.assign(href('/publications/')) },
    { id: 'page-cv', title: 'Curriculum vitae page', group: 'Page', keywords: 'resume print', run: () => window.location.assign(href('/cv/')) },
    ...site.projects.map((p): Command => ({ id: `project-${p.id}`, title: p.title, group: 'Project', keywords: p.summary, run: () => window.location.assign(href(`/projects/${p.id}/`)) })),
    ...site.publications.map((p): Command => ({ id: `publication-${p.id}`, title: p.title, group: 'Publication', keywords: p.venue, run: () => window.location.assign(`${href('/publications/')}#${p.id}`) })),
    { id: 'tool-fits', title: 'Open the FITS viewer', group: 'Instrument', keywords: 'image astronomy file', run: () => goToSection('fits') },
    { id: 'tool-latent', title: 'Open the latent space', group: 'Instrument', keywords: 'pca point cloud', run: () => goToSection('latent') },
    { id: 'act-observatory', title: 'Enter observatory mode', group: 'Action', keywords: 'explore free camera', disabled: scene !== 'running', run: () => store.set({ observatory: true }) },
    { id: 'act-motion', title: 'Toggle animation', group: 'Action', keywords: 'reduce motion', run: () => setMotion(!store.get().motion) },
    { id: 'act-3d-off', title: 'Turn 3D off', group: 'Action', keywords: 'quality performance', run: () => setQuality('off') },
    { id: 'act-3d-auto', title: 'Set quality to automatic', group: 'Action', keywords: '3d on', run: () => setQuality('auto') },
    { id: 'act-settings', title: 'Display settings', group: 'Action', keywords: 'quality accessibility', run: () => setSettingsOpen(true) },
  ], [scene]);

  useEffect(() => {
    setMac(/mac|iphone|ipad/i.test(navigator.userAgent));
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        store.set({ observatory: false, palette: !store.get().palette });
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  return (
    <>
      <div className="tools">
        <button type="button" onClick={() => store.set({ palette: true })} aria-keyshortcuts="Control+K Meta+K">
          Search <kbd>{mac ? '⌘' : 'Ctrl'} K</kbd>
        </button>
        <button type="button" className="tools__observatory" disabled={scene !== 'running'} aria-pressed={observatory}
          onClick={() => store.set({ observatory: true })}>Observatory</button>
        <button type="button" onClick={() => setSettingsOpen(true)}>Display</button>
      </div>
      <Palette commands={commands} />
      <Settings open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <Observatory />
      <Rail />
      <Hud />
    </>
  );
}
