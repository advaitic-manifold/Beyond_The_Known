import { site } from '../../data';
import { href } from '../../lib/url';
import { SPECTRAL_HEX } from '../../engine/cosmos/content';
import { Section } from './Section';
import { Template } from '../ui/Template';

function GalaxyGlyph({ color, arms }: { color: string; arms: number }) {
  const paths = Array.from({ length: arms }, (_, a) => {
    const points = Array.from({ length: 40 }, (_, i) => {
      const r = 3 + i * 0.68, angle = (a / arms) * Math.PI * 2 + Math.log(r / 3) * 1.9;
      return `${(32 + Math.cos(angle) * r).toFixed(1)} ${(32 + Math.sin(angle) * r * 0.62).toFixed(1)}`;
    });
    return `M${points.join('L')}`;
  });
  return (
    <svg className="glyph-galaxy" viewBox="0 0 64 64" aria-hidden="true">
      {paths.map((d) => <path key={d} d={d} fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeDasharray="0.5 2.6" />)}
      <circle cx="32" cy="32" r="3.2" fill={color} />
    </svg>
  );
}

export function Research() {
  return (
    <Section id="research" title="Research" intro="Each area is a galaxy in the sky behind this page. Colour identifies the area throughout the site.">
      <ul className="catalogue">
        {site.areas.map((area, i) => {
          const projects = site.projects.filter((p) => p.areaIds.includes(area.id));
          return (
            <li key={area.id} id={`area-${area.id}`}>
              <GalaxyGlyph color={SPECTRAL_HEX[area.spectral]} arms={2 + (i % 2)} />
              <div>
                <h3>{area.name} <Template show={area.template} /></h3>
                <p>{area.summary}</p>
                <details>
                  <summary>{area.questions.length > 0 ? 'Questions, methods and projects' : 'Methods and projects'}</summary>
                  {area.questions.length > 0 && <ul>{area.questions.map((q) => <li key={q}>{q}</li>)}</ul>}
                  <p>Methods: {area.methods.join(', ')}.</p>
                  {projects.length > 0 && <p>Projects: {projects.map((p, k) => <span key={p.id}>{k > 0 && ', '}<a href={href(`/projects/${p.id}/`)}>{p.title}</a></span>)}</p>}
                </details>
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
