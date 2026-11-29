import type { ReactNode } from 'react';
import { site } from '../../data';
import { href } from '../../lib/url';
import { Section } from './Section';
import { Template } from '../ui/Template';

export function Projects({ children }: { children?: ReactNode }) {
  return (
    <Section id="projects" title="Projects" layout="wide" intro="A galaxy of planetary systems. Choose a star to see what it is made of.">
      {children}
      <h3 className="sub">All projects</h3>
      <ul className="entries">
        {site.projects.map((p) => (
          <li key={p.id}><a href={href(`/projects/${p.id}/`)}>{p.title}</a> <Template show={p.template} /><span>{p.summary}</span></li>
        ))}
      </ul>
    </Section>
  );
}

export function Publications({ children, standalone }: { children?: ReactNode; standalone?: boolean }) {
  return (
    <Section id="publications" title="Publications" layout="wide" headingLevel={standalone ? 1 : 2}
      intro="Publications are stars. Lines join the ones that share a research area.">
      {standalone && <h2 className="sr-only">Constellation and selected entry</h2>}
      {children}
    </Section>
  );
}

export function Skills({ children }: { children?: ReactNode }) {
  return (
    <Section id="skills" title="Skills" layout="wide" intro="Knowledge clusters, connected where a project draws on both. No ratings: the projects are the evidence.">
      {children}
      <div className="skill-index">
        {site.clusters.map((c) => (
          <div key={c.id}>
            <h3>{c.name} <Template show={c.template} /></h3>
            <p>{c.summary}</p>
            <ul>{c.skills.map((s) => <li key={s.id}>{s.name}<span>{s.note}</span></li>)}</ul>
          </div>
        ))}
      </div>
    </Section>
  );
}
