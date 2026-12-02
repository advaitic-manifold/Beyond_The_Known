import { site, areaById } from '../../data';
import { href } from '../../lib/url';
import { STATUS_LABEL } from '../islands/ProjectGalaxy';
import { Section } from './Section';
import { Template } from '../ui/Template';

export function ProjectDetail({ id }: { id: string }) {
  const p = site.projects.find((x) => x.id === id)!;
  const skills = site.clusters.flatMap((c) => c.skills).filter((s) => p.skillIds.includes(s.id));
  const publications = site.publications.filter((x) => x.projectIds.includes(p.id));
  return (
    <Section id="project" station={p.flagship ? 'sentinel' : 'projects'} title={p.title} intro={p.summary} headingLevel={1}>
      <p className="meta">{[p.status && STATUS_LABEL[p.status], p.areaIds.map((a) => areaById(a)?.name).filter(Boolean).join(', ')].filter(Boolean).map((x) => `${x}. `)}<Template show={p.template} /></p>
      {p.description.map((d) => <p key={d}>{d}</p>)}
      <h2>Components</h2>
      <dl className="principles">{p.components.map((c) => <div key={c.name}><dt>{c.name}</dt><dd>{c.role}</dd></div>)}</dl>
      {skills.length > 0 && <><h2>Draws on</h2><p>{skills.map((s) => s.name).join(', ')}.</p></>}
      {publications.length > 0 && <><h2>Related publications</h2><ul>{publications.map((x) => <li key={x.id}><a href={`${href('/publications/')}#${x.id}`}>{x.title}</a> {x.status && <> ({x.status})</>} <Template show={x.template} /></li>)}</ul></>}
      <div className="link-row">
        {p.flagship && <a className="button" href={href('/research/cosmic-sentinel/')}>Open the teaching demonstration</a>}
        {p.links.map((l) => <a key={l.url} className="button button--quiet" href={l.url}>{l.label}</a>)}
        <a className="button button--quiet" href={`${href('/')}#projects`}>Back to all projects</a>
      </div>
    </Section>
  );
}
