import { useEffect, useState } from 'react';
import { site, areaById } from '../../data';
import { constellationLayout } from '../../lib/layout';
import { toBibtex } from '../../lib/bibtex';
import { Template } from '../ui/Template';
import { venueLine } from '../../lib/format';
import type { Publication } from '../../data/types';

export const TYPE_LABEL: Record<Publication['type'], string> = {
  journal: 'Journal article', conference: 'Conference paper', preprint: 'Preprint', thesis: 'Thesis', manuscript: 'Manuscript', 'in-preparation': 'In preparation',
};
const layout = constellationLayout(site.publications, site.areas);
const typesPresent = Object.entries(TYPE_LABEL).filter(([k]) => site.publications.some((p) => p.type === k));

export default function PublicationExplorer() {
  const [area, setArea] = useState('all');
  const [type, setType] = useState('all');
  const [selected, setSelected] = useState(site.publications[0]?.id ?? '');
  const [copied, setCopied] = useState('');
  const matches = (p: Publication) => (area === 'all' || p.areaIds.includes(area)) && (type === 'all' || p.type === type);
  const list = site.publications.filter(matches).sort((a, b) => (b.year ?? 0) - (a.year ?? 0));

  useEffect(() => {
    // Links from the command palette point at a single entry.
    const fromHash = () => { const id = location.hash.slice(1); if (site.publications.some((p) => p.id === id)) { setSelected(id); setArea('all'); setType('all'); } };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, []);

  if (site.publications.length === 0) return <p>No publications are listed yet.</p>;
  const shown = list.find((p) => p.id === selected) ?? list[0];
  const pos = (id: string) => layout.stars.find((s) => s.id === id)!;
  const active = (id: string) => list.some((p) => p.id === id);

  const copy = async (p: Publication) => {
    try { await navigator.clipboard.writeText(toBibtex(p)); setCopied(`BibTeX for “${p.title}” copied.`); }
    catch { setCopied('Copying is blocked by the browser. The entry is shown below.'); }
  };

  return (
    <div className="instrument">
      <div className="toolbar">
        <label>Research area<select value={area} onChange={(e) => setArea(e.target.value)}><option value="all">All areas</option>{site.areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
        <label>Type<select value={type} onChange={(e) => setType(e.target.value)}><option value="all">All types</option>{typesPresent.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <span role="status">{list.length} of {site.publications.length} shown</span>
      </div>
      <div className="split">
        <div className="stage">
          <svg className="stage__flat constellation" viewBox={`0 0 ${layout.width} ${layout.height}`} role="group" aria-label="Constellation of publications">
            {layout.lines.map((l) => (
              <line key={`${l.areaId}-${l.source}-${l.target}`} className={active(l.source) && active(l.target) && (area === 'all' || area === l.areaId) ? '' : 'is-dim'}
                x1={pos(l.source).x} y1={pos(l.source).y} x2={pos(l.target).x} y2={pos(l.target).y} />
            ))}
            {site.publications.map((p) => {
              const s = pos(p.id), on = active(p.id), r = s.magnitude ? 9 : 6.5;
              return (
                <g key={p.id} className={`star${on ? '' : ' is-dim'}${shown?.id === p.id ? ' is-selected' : ''}`} transform={`translate(${s.x} ${s.y})`}
                  role="button" tabIndex={on ? 0 : -1} aria-label={p.title} aria-pressed={shown?.id === p.id}
                  onClick={() => on && setSelected(p.id)} onKeyDown={(e) => { if (on && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setSelected(p.id); } }}>
                  <circle className="hit" r={40} />
                  <circle className="ring" r={r + 9} />
                  <path d={`M0 ${-r * 2.1}L${r * 0.32} ${-r * 0.32}L${r * 2.1} 0L${r * 0.32} ${r * 0.32}L0 ${r * 2.1}L${-r * 0.32} ${r * 0.32}L${-r * 2.1} 0L${-r * 0.32} ${-r * 0.32}Z`} className={p.template ? 'glyph glyph--template' : 'glyph'} />
                </g>
              );
            })}
          </svg>
        </div>
        <div>
          {shown ? (
            <div className="detail" aria-live="polite">
              <h3>{shown.title} <Template show={shown.template} /></h3>
              <p>{shown.authors.join(', ')}</p>
              <p>{[TYPE_LABEL[shown.type], venueLine(shown)].filter(Boolean).join(', ')}</p>
              {shown.status && <p><strong>Status:</strong> {shown.status}</p>}
              <p>Areas: {shown.areaIds.map((a) => areaById(a)?.name).filter(Boolean).join(', ') || 'not assigned'}</p>
              {shown.abstract && <p>{shown.abstract}</p>}
              <p className="link-row">
                {shown.doi && <a href={`https://doi.org/${shown.doi}`}>DOI</a>}
                {shown.arxiv && <a href={`https://arxiv.org/abs/${shown.arxiv}`}>arXiv</a>}
                {shown.url && <a href={shown.url}>Full text</a>}
                {!shown.template && <button type="button" className="button button--quiet" onClick={() => void copy(shown)}>Copy BibTeX</button>}
              </p>
              <p role="status">{copied}</p>
              {copied.startsWith('Copying is blocked') && <pre tabIndex={0}>{toBibtex(shown)}</pre>}
            </div>
          ) : <p>No publication matches these filters.</p>}
        </div>
      </div>
      <h3 className="sub">Publication list</h3>
      <ol className="entries">
        {list.map((p) => (
          <li key={p.id} id={p.id}>
            <button type="button" aria-pressed={shown?.id === p.id} onClick={() => setSelected(p.id)}>{p.title}</button> <Template show={p.template} />
            <span>{p.authors.join(', ')}. {venueLine(p)}. {p.status ?? TYPE_LABEL[p.type]}.</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
