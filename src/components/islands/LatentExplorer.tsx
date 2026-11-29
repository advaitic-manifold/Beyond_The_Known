import { useEffect, useRef, useState } from 'react';
import { computeLatent } from '../../lib/compute';
import { LATENT_KINDS, LATENT_LABEL, type LatentDataset, type LatentKind, type LatentPoint } from '../../lib/latent';
import { LATENT_COLOR, LATENT_SHAPE } from '../../lib/latentStyle';
import { useNearOrIdle, useViewer } from '../ui/hooks';
import { ViewSwitch } from '../ui/ViewSwitch';

function Mark({ kind, x, y, r, dim }: { kind: LatentKind; x: number; y: number; r: number; dim?: boolean }) {
  const color = dim ? '#2b3657' : LATENT_COLOR[kind];
  switch (LATENT_SHAPE[kind]) {
    case 'ring': return <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={1.6} />;
    case 'square': return <rect x={x - r} y={y - r} width={r * 2} height={r * 2} fill={color} />;
    case 'diamond': return <path d={`M${x} ${y - r * 1.3}L${x + r * 1.3} ${y}L${x} ${y + r * 1.3}L${x - r * 1.3} ${y}Z`} fill={color} />;
    case 'triangle': return <path d={`M${x} ${y - r * 1.3}L${x + r * 1.2} ${y + r}L${x - r * 1.2} ${y + r}Z`} fill={color} />;
    case 'dot': return <circle cx={x} cy={y} r={r * 0.65} fill={color} />;
    default: return <circle cx={x} cy={y} r={r} fill={color} />;
  }
}

export default function LatentExplorer() {
  const root = useRef<HTMLDivElement>(null);
  const near = useNearOrIdle(root);
  const [data, setData] = useState<LatentDataset | null>(null);
  const [error, setError] = useState('');
  const [kind, setKind] = useState<LatentKind | 'all'>('all');
  const [point, setPoint] = useState<LatentPoint | null>(null);
  const [three, setThree] = useState(true);

  useEffect(() => {
    if (!near || data) return;
    computeLatent(11, 600).then(setData).catch((e: Error) => setError(e.message));
  }, [near, data]);

  const { container, view, available } = useViewer(three && !!data, async () => {
    const { latentScene } = await import('../../engine/viewers/latentScene');
    return (element: HTMLElement, motion: boolean) => latentScene(element, data!, { motion, onPick: (id) => setPoint(data!.points[Number(id)] ?? null) });
  });
  useEffect(() => { view?.highlight(kind); }, [view, kind]);
  useEffect(() => { view?.select(point?.id ?? null); }, [view, point]);

  const sx = (v: number) => 300 + v * 270, sy = (v: number) => 220 - v * 195;
  const centroid = (k: LatentKind) => {
    const members = data!.points.filter((p) => p.kind === k);
    return [0, 1, 2].map((i) => members.reduce((s, p) => s + p.position[i]!, 0) / members.length);
  };

  return (
    <div className="instrument" ref={root}>
      <div className="toolbar">
        <ViewSwitch three={three} onChange={setThree} available={available} />
        <label>Highlight<select value={kind} onChange={(e) => setKind(e.target.value as LatentKind | 'all')}>
          <option value="all">All kinds</option>{LATENT_KINDS.map((k) => <option key={k} value={k}>{LATENT_LABEL[k]}</option>)}
        </select></label>
        {point && <button type="button" className="button button--quiet" onClick={() => setPoint(null)}>Clear selection</button>}
      </div>
      {error && <p role="alert" className="error">The projection could not be computed: {error}</p>}
      <div className="split">
        <div className="stage">
          <div ref={container} className="stage__3d" hidden={!three || !available || !data} />
          {data ? (!view || !three) && (
            <svg className="stage__flat" viewBox="0 0 600 440" role="img" aria-label="First two principal components of 600 synthetic cutouts, coloured by kind">
              <path className="axis" d="M20 220H580M300 30V425" />
              <text x={588} y={430} textAnchor="end">Across: component 1</text><text x={12} y={22}>Up: component 2</text>
              {data.points.map((p) => (
                <g key={p.id} onClick={() => setPoint(p)}>
                  <Mark kind={p.kind} x={sx(p.position[0])} y={sy(p.position[1])} r={point?.id === p.id ? 8 : 3.4} dim={kind !== 'all' && p.kind !== kind} />
                </g>
              ))}
            </svg>
          ) : !error && <p role="status" className="computing">Computing the projection of 600 synthetic cutouts.</p>}
        </div>
        <div>
          <ul className="legend">
            {LATENT_KINDS.map((k) => (
              <li key={k}><button type="button" aria-pressed={kind === k} onClick={() => setKind(kind === k ? 'all' : k)}>
                <svg viewBox="0 0 16 16" aria-hidden="true"><Mark kind={k} x={8} y={8} r={4.5} /></svg>{LATENT_LABEL[k]}
              </button></li>
            ))}
          </ul>
          <div className="detail" aria-live="polite">
            {point ? <><h3>{LATENT_LABEL[point.kind]}</h3><p>Synthetic cutout {point.id + 1} at ({point.position.map((v) => v.toFixed(2)).join(', ')}).</p></>
              : <p>Select a point to read its kind and coordinates.</p>}
          </div>
          {data && (
            <>
              <p>Variance carried by the three components: {data.explained.map((v) => `${(v * 100).toFixed(1)}%`).join(', ')}.</p>
              <details><summary>Cluster centres as a table</summary>
                <div className="table-scroll"><table>
                  <thead><tr><th scope="col">Kind</th><th scope="col">PC 1</th><th scope="col">PC 2</th><th scope="col">PC 3</th></tr></thead>
                  <tbody>{LATENT_KINDS.map((k) => <tr key={k}><th scope="row">{LATENT_LABEL[k]}</th>{centroid(k).map((v, i) => <td key={i}>{v.toFixed(2)}</td>)}</tr>)}</tbody>
                </table></div>
              </details>
            </>
          )}
        </div>
      </div>
      <p className="aside">Each point is a synthetic difference cutout described by pooled responses of hand-designed filters, then reduced with principal component analysis. This is not a learned latent space.</p>
    </div>
  );
}
