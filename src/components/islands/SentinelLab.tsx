import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { PlateCanvas, type Marker } from '../ui/PlateCanvas';
import { useNearOrIdle } from '../ui/hooks';
import { computePipeline } from '../../lib/compute';
import { DEFAULT_PARAMS, PATCH, type PipelineParams, type PipelineResult } from '../../lib/sentinel/pipeline';
import { CLASS_LABEL, interpret } from '../../lib/sentinel/interpret';
import { percentileLimits } from '../../lib/stretch';
import { SENTINEL_STAGES } from '../../data/sentinel';

type StageId = (typeof SENTINEL_STAGES)[number]['id'];

const symmetric = (data: ArrayLike<number>): [number, number] => {
  const [lo, hi] = percentileLimits(data, 1, 99.5);
  const m = Math.max(Math.abs(lo), Math.abs(hi));
  return [-m, m];
};

function crop(data: Float32Array, n: number, cx: number, cy: number, size = 25): Float32Array {
  const out = new Float32Array(size * size).fill(NaN);
  const h = size >> 1;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const sx = cx - h + x, sy = cy - h + y;
    if (sx >= 0 && sy >= 0 && sx < n && sy < n) out[y * size + x] = data[sy * n + sx]!;
  }
  return out;
}

function Figure({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return <figure className="figure">{children}<figcaption><strong>{title}</strong>{note && <span>{note}</span>}</figcaption></figure>;
}

function Slider({ label, value, min, max, step, onChange, hint }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; hint: string }) {
  const id = useId();
  return (
    <div className="control">
      <label htmlFor={id}>{label} <output>{value.toFixed(2)}</output></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <small>{hint}</small>
    </div>
  );
}

/** Runs the whole demonstration pipeline in the browser and shows every intermediate step. */
export default function SentinelLab() {
  const root = useRef<HTMLDivElement>(null);
  const near = useNearOrIdle(root);
  const [params, setParams] = useState<PipelineParams>(DEFAULT_PARAMS);
  const [result, setResult] = useState<PipelineResult | null>(null);
  const [error, setError] = useState('');
  const [stage, setStage] = useState<StageId>('observe');
  const [layer, setLayer] = useState<'reference' | 'science' | 'difference'>('science');
  const [feature, setFeature] = useState(0);
  // Until someone picks a patch, attention starts on the selected candidate.
  const [picked, setPicked] = useState<{ x: number; y: number } | null>(null);
  const [selected, setSelected] = useState(0);
  const [showTruth, setShowTruth] = useState(false);
  const request = useRef(0);

  const set = (change: Partial<PipelineParams>) => setParams((p) => ({ ...p, ...change }));

  useEffect(() => {
    if (!near) return;
    const id = ++request.current;
    // A short delay merges rapid slider movement into one computation.
    const timer = setTimeout(() => {
      computePipeline(params)
        .then((r) => { if (id === request.current) { setResult(r); setError(''); } })
        .catch((e: Error) => { if (id === request.current) setError(e.message); });
    }, result ? 90 : 0);
    return () => clearTimeout(timer);
    // `result` is only read to skip the delay on the first run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [near, params]);

  useEffect(() => { setSelected(0); setPicked(null); }, [params.seed, params.rejectCosmicRays]);

  const limits = useMemo(() => {
    if (!result) return null;
    return {
      sky: percentileLimits(result.science, 1, 99.3),
      raw: percentileLimits(result.scene.science, 1, 99.3),
      diff: symmetric(result.difference),
    };
  }, [result]);

  const tabKey = (e: KeyboardEvent) => {
    const i = SENTINEL_STAGES.findIndex((s) => s.id === stage);
    const next = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? SENTINEL_STAGES.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const target = SENTINEL_STAGES[(next + SENTINEL_STAGES.length) % SENTINEL_STAGES.length]!;
    setStage(target.id);
    document.getElementById(`tab-${target.id}`)?.focus();
  };

  const info = SENTINEL_STAGES.find((s) => s.id === stage)!;

  function body(r: PipelineResult, l: NonNullable<typeof limits>) {
    const n = r.scene.size, side = n / PATCH;
    const candidate = r.candidates[Math.min(selected, r.candidates.length - 1)];
    const patch = picked ?? (candidate ? { x: candidate.x, y: candidate.y } : { x: n >> 1, y: n >> 1 });
    const token = Math.floor(patch.y / PATCH) * side + Math.floor(patch.x / PATCH);
    const markers: Marker[] = r.candidates.map((c, i) => ({ x: c.x, y: c.y, label: String(i + 1), active: i === selected }));
    switch (stage) {
      case 'observe': {
        const data = layer === 'reference' ? r.scene.reference : layer === 'science' ? r.scene.science : r.difference;
        return (
          <>
            <div className="segmented" role="group" aria-label="Observation layer">
              {(['reference', 'science', 'difference'] as const).map((k) => (
                <button key={k} type="button" aria-pressed={layer === k} onClick={() => setLayer(k)}>{k[0]!.toUpperCase() + k.slice(1)}</button>
              ))}
            </div>
            <div className="lab-grid lab-grid--focus">
              <Figure title={`${layer[0]!.toUpperCase() + layer.slice(1)} image`} note={layer === 'difference' ? 'After the preprocessing chosen in the next step.' : 'Raw synthetic exposure, in electrons.'}>
                <PlateCanvas data={data} width={n} height={n} limits={layer === 'difference' ? l.diff : l.raw} stretch={layer === 'difference' ? 'linear' : 'asinh'} label={`${layer} image`} />
              </Figure>
              <dl className="readout">
                <div><dt>Field size</dt><dd>{n} × {n} pixels</dd></div>
                <div><dt>Point-spread width (σ)</dt><dd>{r.scene.psfSigma} pixels</dd></div>
                <div><dt>Read noise</dt><dd>{r.scene.readNoise} electrons</dd></div>
                <div><dt>Mean sky level</dt><dd>{r.skyLevel.toFixed(1)} electrons</dd></div>
              </dl>
            </div>
          </>
        );
      }
      case 'prepare':
        return (
          <>
            <fieldset className="toggles">
              <legend>Preprocessing steps</legend>
              <label><input type="checkbox" checked={params.subtractBackground} onChange={(e) => set({ subtractBackground: e.target.checked })} /> Subtract tiled background</label>
              <label><input type="checkbox" checked={params.rejectCosmicRays} onChange={(e) => set({ rejectCosmicRays: e.target.checked })} /> Reject cosmic rays</label>
              <label><input type="checkbox" checked={params.noiseNormalise} onChange={(e) => set({ noiseNormalise: e.target.checked })} /> Scale by per-pixel noise</label>
            </fieldset>
            <div className="lab-grid">
              <Figure title="Before" note="Raw science exposure"><PlateCanvas data={r.scene.science} width={n} height={n} limits={l.raw} label="Raw science image" /></Figure>
              <Figure title="After" note={`${r.rejectedPixels} pixels replaced`}><PlateCanvas data={r.science} width={n} height={n} limits={l.sky} label="Prepared science image" /></Figure>
              <Figure title="Difference" note={params.noiseNormalise ? 'Units of expected noise (σ)' : 'Units of the measured scatter'}><PlateCanvas data={r.difference} width={n} height={n} limits={l.diff} stretch="linear" label="Difference image" /></Figure>
            </div>
          </>
        );
      case 'features': {
        const map = r.maps[feature]!;
        return (
          <>
            <div className="lab-grid lab-grid--focus">
              <Figure title={map.label} note="Positive response after rectification">
                <PlateCanvas data={map.map} width={n} height={n} limits={percentileLimits(map.map, 1, 99.7)} map="viridis" label={`Feature map: ${map.label}`} />
              </Figure>
              <div className="thumbs" role="group" aria-label="Feature channels">
                {r.maps.map((m, i) => (
                  <button key={m.id} type="button" aria-pressed={i === feature} onClick={() => setFeature(i)}>
                    <PlateCanvas data={m.map} width={n} height={n} limits={percentileLimits(m.map, 1, 99.7)} map="viridis" label={m.label} />
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        );
      }
      case 'attention': {
        const row = r.weights[token]!;
        const entropy = -row.reduce((s, w) => s + (w > 0 ? w * Math.log(w) : 0), 0) / Math.log(row.length);
        return (
          <div className="lab-grid lab-grid--focus">
            <Figure title="Attention from the selected patch" note="Point at the image, or focus it and use the arrow keys">
              <PlateCanvas data={r.difference} width={n} height={n} limits={l.diff} stretch="linear" label="Difference image with attention weights"
                overlay={row} overlaySide={side} cursor={patch} keyStep={PATCH} onPick={(x, y) => setPicked({ x, y })} />
            </Figure>
            <div>
              <Slider label="Temperature" value={params.temperature} min={0.2} max={4} step={0.1} onChange={(v) => set({ temperature: v })}
                hint="Low values concentrate attention on the most similar patches. High values spread it out." />
              <dl className="readout">
                <div><dt>Query patch</dt><dd>row {Math.floor(token / side) + 1}, column {(token % side) + 1}</dd></div>
                <div><dt>Weight on itself</dt><dd>{(row[token]! * 100).toFixed(2)}%</dd></div>
                <div><dt>Spread (normalised entropy)</dt><dd>{entropy.toFixed(3)}</dd></div>
              </dl>
              <p className="aside">A patch unlike anything else in the field attends almost entirely to itself, while plain background spreads its attention widely. These weights come from dot products between pooled filter responses. Nothing is learned, so they show similarity, not explanation.</p>
            </div>
          </div>
        );
      }
      case 'fusion': {
        const half = r.fused[0]!.length / 2;
        const norm = (from: number) => Float32Array.from(r.fused, (row) => Math.hypot(...row.slice(from, from + half)));
        const local = norm(0), contrast = norm(half);
        return (
          <>
            <Slider label="Context gate" value={params.gate} min={0} max={1} step={0.05} onChange={(v) => set({ gate: v })}
              hint="At zero only local features are used. Raising it adds how much each patch differs from the patches it attends to." />
            <div className="lab-grid">
              <Figure title="Local features" note="Magnitude per patch"><PlateCanvas data={local} width={side} height={side} limits={percentileLimits(local, 0, 100)} map="viridis" stretch="sqrt" label="Local feature magnitude per patch" /></Figure>
              <Figure title="Contrast with context" note="Local minus attended, scaled by the gate"><PlateCanvas data={contrast} width={side} height={side} limits={percentileLimits(local, 0, 100)} map="viridis" stretch="sqrt" label="Context contrast magnitude per patch" /></Figure>
              <dl className="readout">
                <div><dt>Tokens</dt><dd>{r.fused.length}</dd></div>
                <div><dt>Features per token</dt><dd>{half} local + {half} contrast</dd></div>
              </dl>
            </div>
          </>
        );
      }
      case 'anomaly': {
        const scores = Float32Array.from(r.scores);
        return (
          <>
            <Slider label="Covariance shrinkage" value={params.shrinkage} min={0.05} max={1} step={0.05} onChange={(v) => set({ shrinkage: v })}
              hint="Higher values trust correlations between features less." />
            <div className="lab-grid">
              <Figure title="Anomaly map" note="Mahalanobis distance of each patch"><PlateCanvas data={scores} width={side} height={side} limits={percentileLimits(scores, 2, 100)} map="heat" stretch="linear" label="Anomaly score per patch" /></Figure>
              <Figure title="Ranked positions" note="Numbered by anomaly score"><PlateCanvas data={r.difference} width={n} height={n} limits={l.diff} stretch="linear" markers={markers} label="Difference image with ranked candidates" /></Figure>
              <div className="table-scroll">
                <table>
                  <caption>Highest ranked positions. Select one to examine it.</caption>
                  <thead><tr><th scope="col">Rank</th><th scope="col">x, y</th><th scope="col">Score</th><th scope="col">Peak σ</th><th scope="col">Reading</th></tr></thead>
                  <tbody>
                    {r.candidates.map((c, i) => (
                      <tr key={c.token} className={i === selected ? 'is-selected' : undefined}>
                        <th scope="row"><button type="button" aria-pressed={i === selected} onClick={() => { setSelected(i); setStage('interpret'); }}>{i + 1}</button></th>
                        <td>{c.x}, {c.y}</td><td>{c.score.toFixed(1)}</td><td>{c.peakSnr.toFixed(1)}</td><td>{CLASS_LABEL[c.classification]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        );
      }
      case 'interpret': {
        if (!candidate) return <p>No candidates were ranked for this field.</p>;
        const text = interpret(candidate, r.pointConcentration);
        return (
          <>
            <div className="segmented" role="group" aria-label="Candidate">
              {r.candidates.map((c, i) => <button key={c.token} type="button" aria-pressed={i === selected} onClick={() => setSelected(i)}>Candidate {i + 1}</button>)}
            </div>
            <div className="lab-grid">
              {([['Reference', r.reference, l.sky], ['Science', r.science, l.sky], ['Difference', r.difference, l.diff]] as const).map(([title, data, lim]) => (
                <Figure key={title} title={title}>
                  <PlateCanvas data={crop(data, n, candidate.x, candidate.y)} width={25} height={25} limits={lim} stretch={title === 'Difference' ? 'linear' : 'asinh'} label={`${title} cut-out around candidate ${selected + 1}`} />
                </Figure>
              ))}
            </div>
            <div className="report" aria-live="polite">
              <h4>{CLASS_LABEL[candidate.classification]}</h4>
              <p>{text.reading}</p>
              <p><strong>What could mislead:</strong> {text.caveat}</p>
              <p><strong>Next check:</strong> {text.followUp}</p>
              <label><input type="checkbox" checked={showTruth} onChange={(e) => setShowTruth(e.target.checked)} /> Reveal the injected truth</label>
              {showTruth && (
                <p className="truth">
                  {candidate.matched
                    ? `Injected: ${candidate.matched.description} at ${candidate.matched.x}, ${candidate.matched.y}.`
                    : 'Nothing was injected here. This patch ranked highly because of noise or residuals, which is why a score alone is not a discovery.'}
                </p>
              )}
            </div>
          </>
        );
      }
    }
  }

  return (
    <div className="lab" ref={root}>
      <p className="notice"><strong>Teaching demonstration on synthetic data.</strong> Fixed filters and untrained attention, not the manuscript’s method. These outputs are not research results.</p>
      <div className="tabs" role="tablist" aria-label="Pipeline stages" onKeyDown={tabKey}>
        {SENTINEL_STAGES.map((s) => (
          <button key={s.id} id={`tab-${s.id}`} type="button" role="tab" aria-selected={s.id === stage} aria-controls="sentinel-panel"
            tabIndex={s.id === stage ? 0 : -1} onClick={() => setStage(s.id)}>{s.title}</button>
        ))}
      </div>
      <div id="sentinel-panel" className="lab-panel" role="tabpanel" aria-labelledby={`tab-${stage}`}>
        <div className="lab-panel__head">
          <div><h3>{info.title}</h3><p>{info.text}</p></div>
          <button type="button" className="button button--quiet" onClick={() => set({ seed: params.seed + 1 })}>New synthetic field</button>
        </div>
        {error ? <p role="alert">The demonstration stopped: {error}. Choose a new field to retry.</p>
          : result && limits ? body(result, limits)
          : <p role="status" className="computing">Preparing the synthetic field. This demonstration needs JavaScript; every stage is also described in text below.</p>}
        <p className="seed">Field seed {params.seed}. The same seed always produces the same field.</p>
      </div>
    </div>
  );
}
