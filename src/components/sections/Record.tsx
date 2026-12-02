import type { ReactNode } from 'react';
import { site, areaById } from '../../data';
import { href } from '../../lib/url';
import { formatDate, venueLine } from '../../lib/format';
import { Section } from './Section';
import { Template } from '../ui/Template';

export function Experience() {
  return (
    <Section id="experience" title="Experience" intro="Research, peer review and industry roles.">
      {site.experience.length === 0 ? <p>No appointments are listed yet.</p> : (
        <ol className="orbit-list">
          {site.experience.map((e) => (
            <li key={e.id}>
              <h3>{e.role} <Template show={e.template} /></h3>
              <p className="meta">{[e.organisation, e.location].filter(Boolean).join(', ')}. {e.period}.</p>
              {e.summary && <p>{e.summary}</p>}
              {e.contributions.length > 0 && <ul>{e.contributions.map((c) => <li key={c}>{c}</li>)}</ul>}
              <p className="meta">{e.areaIds.map((a) => areaById(a)?.name).filter(Boolean).join(', ')}</p>
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}

export function Timeline({ children }: { children?: ReactNode }) {
  return (
    <Section id="timeline" title="Research timeline" layout="wide" intro="Milestones on three orbital paths: education, research and engineering.">
      {children}
    </Section>
  );
}

/** The full curriculum vitae, generated from the same data as the rest of the site. */
export function CvDocument() {
  const p = site.profile;
  const demos = site.projects.filter((x) => x.links.length > 0);
  return (
    <article className="cv-document" data-station="cv" aria-labelledby="cv-name">
      <header>
        <h1 id="cv-name">{p.name} <Template show={p.template} /></h1>
        <p>{p.role}. {p.affiliation}, {p.location}.</p>
        <p>{[p.email && <a key="mail" href={`mailto:${p.email}`}>{p.email}</a>, ...p.links.map((l) => <a key={l.url} href={l.url}>{l.label}</a>)].filter(Boolean).map((x, i) => <span key={i}>{i > 0 && ', '}{x}</span>)}</p>
      </header>
      <section><h2>Professional summary</h2><p>{p.summary}</p></section>
      <section><h2>Research interests</h2><ul>{p.interests.map((x) => <li key={x}>{x}</li>)}</ul></section>
      {site.education.length > 0 && <section><h2>Education</h2>{site.education.map((e) => (
        <div key={e.id} className="cv-entry"><h3>{e.degree} <Template show={e.template} /></h3><p>{e.institution}, {e.period}. {e.detail}</p></div>
      ))}</section>}
      {site.publications.length > 0 && <section><h2>Research papers</h2><ol>{site.publications.map((x) => (
        <li key={x.id} className="cv-entry">{x.authors.join(', ')}. <em>{x.title}</em>. {venueLine(x)}.{x.status && <> <strong>Status:</strong> {x.status}.</>}{x.doi && <> doi:{x.doi}</>} <Template show={x.template} />{x.abstract && <p className="cv-detail">{x.abstract}</p>}</li>
      ))}</ol></section>}
      {site.experience.length > 0 && <section><h2>Experience</h2>{site.experience.map((e) => (
        <div key={e.id} className="cv-entry"><h3>{e.role} <Template show={e.template} /></h3><p>{[e.organisation, e.location].filter(Boolean).join(', ')}. {e.period}.</p>{e.summary && <p>{e.summary}</p>}{e.contributions.length > 0 && <ul>{e.contributions.map((c) => <li key={c}>{c}</li>)}</ul>}</div>
      ))}</section>}
      <section><h2>Projects</h2>{site.projects.map((x) => <div key={x.id} className="cv-entry"><h3>{x.title} <Template show={x.template} /></h3><p>{x.summary}</p><div className="cv-detail">{x.description.map((d) => <p key={d}>{d}</p>)}</div></div>)}</section>
      {demos.length > 0 && <section><h2>Live demonstrations</h2><ul>{demos.flatMap((x) => x.links).map((l) => <li key={l.url}>{l.label}: <a href={l.url}>{l.url}</a></li>)}</ul></section>}
      {p.principles.length > 0 && <section><h2>Engineering practices</h2><ul>{p.principles.map((x) => <li key={x.title}><strong>{x.title}:</strong> {x.text}</li>)}</ul></section>}
      {site.clusters.length > 0 && <section><h2>Technical skills</h2><ul>{site.clusters.map((c) => <li key={c.id}><strong>{c.name}:</strong> {c.summary}</li>)}</ul></section>}
      {p.coursework.length > 0 && <section><h2>Relevant coursework</h2><p>{p.coursework.join(', ')}.</p></section>}
      {p.activities.length > 0 && <section><h2>Achievements and activities</h2><ul>{p.activities.map((x) => <li key={x.title}><strong>{x.title}:</strong> {x.text}</li>)}</ul></section>}
    </article>
  );
}

export function CvActions({ onCvPage }: { onCvPage?: boolean }) {
  const { cvPdf } = site.profile;
  return (
    <div className="link-row cv-actions">
      {!onCvPage && <a className="button" href={href('/cv/')}>Read the full CV</a>}
      {cvPdf && <a className="button button--quiet" href={href(cvPdf)} download>Download PDF</a>}
      {onCvPage && <button type="button" className="button" data-print>Print or save as PDF</button>}
    </div>
  );
}

export function CvSummary() {
  return (
    <Section id="cv" title="Curriculum vitae" intro="One page generated from the same records as this site, ready to read or print.">
      <dl className="principles">
        <div><dt>Appointments</dt><dd>{site.experience.map((e) => e.role).join(', ') || 'None listed'}</dd></div>
        <div><dt>Education</dt><dd>{site.education.map((e) => e.degree).join(', ') || 'None listed'}</dd></div>
        <div><dt>Research papers</dt><dd>{site.publications.filter((p) => !p.template).length || 'None listed'}</dd></div>
      </dl>
      <CvActions />
    </Section>
  );
}

export function Contact({ children }: { children?: ReactNode }) {
  const p = site.profile;
  return (
    <Section id="contact" title="Contact" intro="For collaboration, questions about the methods, or a problem in the sky that needs a second pair of eyes.">
      {children}
      {p.links.length > 0 && <ul className="link-row">{p.links.map((l) => <li key={l.url}><a href={l.url} rel="me noopener">{l.label}</a></li>)}</ul>}
    </Section>
  );
}
