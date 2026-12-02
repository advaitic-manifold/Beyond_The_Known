import { site } from '../../data';
import { href } from '../../lib/url';
import { Section } from './Section';
import { Template } from '../ui/Template';

export function Hero() {
  const p = site.profile;
  return (
    <section id="home" data-station="home" className="hero" aria-labelledby="home-title" tabIndex={-1}>
      <div className="hero__text">
        <p className="hero__who">{p.name}, {p.role.charAt(0).toLowerCase() + p.role.slice(1)} <Template show={p.template} /></p>
        <h1 id="home-title">{p.headline}</h1>
        <p className="lede">{p.introduction}</p>
        <div className="link-row">
          <a className="button" href="#sentinel">Open Cosmic Sentinel</a>
          <a className="button button--quiet" href="#about">Start the journey</a>
        </div>
      </div>
      <div className="hero__legend">
        <dl>
          <div><dt>Galaxies</dt><dd>research areas</dd></div>
          <div><dt>Planetary systems</dt><dd>projects</dd></div>
          <div><dt>Constellations</dt><dd>publications and models</dd></div>
          <div><dt>Orbits</dt><dd>experience and milestones</dd></div>
        </dl>
        <p>The ring around the core follows the thin-lens relation <span className="equation">β = θ − θ<sub>E</sub>² / θ</span></p>
      </div>
    </section>
  );
}

export function About() {
  const p = site.profile;
  return (
    <Section id="about" title="About" intro={p.about[0]}>
      {p.about.slice(1).map((text) => <p key={text}>{text}</p>)}
      <h3>Research interests</h3>
      <ul className="questions">{p.interests.map((q) => <li key={q}>{q}</li>)}</ul>
      <h3>How I work</h3>
      <dl className="principles">{p.principles.map((x) => <div key={x.title}><dt>{x.title}</dt><dd>{x.text}</dd></div>)}</dl>
      {p.activities.length > 0 && <>
        <h3>Achievements and activities</h3>
        <dl className="principles">{p.activities.map((x) => <div key={x.title}><dt>{x.title}</dt><dd>{x.text}</dd></div>)}</dl>
      </>}
    </Section>
  );
}
