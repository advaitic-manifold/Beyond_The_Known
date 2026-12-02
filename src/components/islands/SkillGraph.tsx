import { useState } from 'react';
import { site } from '../../data';
import { skillGraph } from '../../lib/layout';
import { href } from '../../lib/url';

const graph = skillGraph(site.clusters, site.projects);

/** Skills as linked clusters. A link means two skills are used in the same project. */
export default function SkillGraph() {
  const [selected, setSelected] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const focus = hover ?? selected;
  const skills = site.clusters.flatMap((c) => c.skills);
  if (skills.length === 0) return <p>No skills are listed yet.</p>;
  const linked = new Set(graph.links.flatMap((l) => (l.source === focus ? [l.target] : l.target === focus ? [l.source] : [])));
  const at = (id: string) => graph.nodes.find((n) => n.id === id)!;
  const skill = skills.find((s) => s.id === focus);
  const uses = site.projects.filter((p) => focus && p.skillIds.includes(focus));

  return (
    <div className="instrument">
      <div className="stage">
        <svg className="stage__flat graph" viewBox={`0 0 ${graph.width} ${graph.height}`} role="group" aria-label="Knowledge clusters">
          {graph.clusters.map((c) => <g key={c.id} className="cluster"><ellipse cx={c.x} cy={c.y} rx={c.r * 1.6} ry={c.r * 1.2} /><text x={c.x} y={c.labelY} textAnchor="middle">{c.name}</text></g>)}
          {graph.links.map((l) => {
            const on = focus === l.source || focus === l.target;
            return <line key={`${l.source}-${l.target}`} className={focus ? (on ? 'is-on' : 'is-dim') : ''} strokeWidth={0.7 + l.weight * 0.6}
              x1={at(l.source).x} y1={at(l.source).y} x2={at(l.target).x} y2={at(l.target).y} />;
          })}
          {graph.nodes.map((n) => (
            <g key={n.id} transform={`translate(${n.x} ${n.y})`} className={`skill${focus && n.id !== focus && !linked.has(n.id) ? ' is-dim' : ''}${n.id === focus ? ' is-on' : ''}`}
              role="button" tabIndex={0} aria-label={n.name} aria-pressed={selected === n.id}
              onPointerEnter={() => setHover(n.id)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(n.id)} onBlur={() => setHover(null)}
              onClick={() => setSelected(selected === n.id ? null : n.id)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(selected === n.id ? null : n.id); } }}>
              <circle className="hit" r={20} /><circle className="dot" r={6} /><text y={-12} textAnchor="middle">{n.name}</text>
            </g>
          ))}
        </svg>
      </div>
      <div className="detail" aria-live="polite">
        {skill ? (
          <>
            <h3>{skill.name}</h3><p>{skill.note}</p>
            <p>{uses.length ? <>Used in: {uses.map((p, i) => <span key={p.id}>{i > 0 && ', '}<a href={href(`/projects/${p.id}/`)}>{p.title}</a></span>)}</> : 'No project on this site is linked to this skill.'}</p>
          </>
        ) : <p>Point at or select a skill to see which projects use it.</p>}
      </div>
    </div>
  );
}
