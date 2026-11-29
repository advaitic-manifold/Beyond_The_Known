import { useState } from 'react';
import { site } from '../../data';
import { orbitLayout, TRACKS } from '../../lib/layout';
import { formatDate } from '../../lib/format';
import { Template } from '../ui/Template';
import type { Track } from '../../data/types';

const TRACK_LABEL: Record<Track, string> = { education: 'Education', research: 'Research', engineering: 'Engineering' };
const layout = orbitLayout(site.milestones);

export default function ResearchTimeline() {
  const [track, setTrack] = useState<Track | 'all'>('all');
  const [selected, setSelected] = useState<string | null>(null);
  const items = layout.points.map((p) => ({ ...p, ...site.milestones.find((m) => m.id === p.id)! }));
  const shown = items.filter((m) => track === 'all' || m.track === track);
  if (items.length === 0) return <p>No milestones are listed yet.</p>;
  const { centre, radii } = layout;

  return (
    <div className="instrument">
      <div className="segmented" role="group" aria-label="Track">
        <button type="button" aria-pressed={track === 'all'} onClick={() => setTrack('all')}>All tracks</button>
        {TRACKS.map((t) => <button key={t} type="button" aria-pressed={track === t} onClick={() => setTrack(t)}>{TRACK_LABEL[t]}</button>)}
      </div>
      <div className="stage" tabIndex={0} role="region" aria-label="Orbit diagram. It scrolls sideways on narrow screens.">
        <svg className="stage__flat orbits" viewBox={`0 0 ${layout.width} ${layout.height}`} role="img" aria-label="Milestones placed on three orbital paths, earliest at the left. The same milestones are listed below.">
          {TRACKS.map((t) => (
            <g key={t} className={`track track--${t}${track !== 'all' && track !== t ? ' is-dim' : ''}`}>
              <path d={`M${centre.x - radii[t].rx} ${centre.y}A${radii[t].rx} ${radii[t].ry} 0 0 1 ${centre.x + radii[t].rx} ${centre.y}`} />
              <text x={centre.x - radii[t].rx - 30} y={centre.y + 17}>{TRACK_LABEL[t]}</text>
            </g>
          ))}
          <circle className="origin" cx={centre.x} cy={centre.y} r={14} />
          {items.map((m, i) => (
            <g key={m.id} className={`milestone track--${m.track}${track !== 'all' && track !== m.track ? ' is-dim' : ''}${selected === m.id ? ' is-on' : ''}`}
              transform={`translate(${m.x} ${m.y})`} onClick={() => setSelected(m.id)}>
              <circle r={22} className="hit" /><circle r={selected === m.id ? 12 : 8} className="dot" /><text y={-18} textAnchor="middle">{i + 1}</text>
            </g>
          ))}
        </svg>
      </div>
      <ol className="timeline-list">
        {shown.map((m) => (
          <li key={m.id} className={`track--${m.track}`} value={items.findIndex((i) => i.id === m.id) + 1}>
            <button type="button" aria-pressed={selected === m.id} onClick={() => setSelected(selected === m.id ? null : m.id)}>{m.title}</button> <Template show={m.template} />
            <span>{formatDate(m.date)}, {TRACK_LABEL[m.track].toLowerCase()}. {m.summary}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
