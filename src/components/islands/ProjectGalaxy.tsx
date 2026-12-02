import { useEffect, useState } from 'react';
import { site, areaById } from '../../data';
import { href } from '../../lib/url';
import { orreryLayout } from '../../lib/layout';
import { useViewer } from '../ui/hooks';
import { ViewSwitch } from '../ui/ViewSwitch';
import { Template } from '../ui/Template';

export const STATUS_LABEL = { design: 'In design', active: 'Active', completed: 'Completed', released: 'Released' } as const;

export default function ProjectGalaxy() {
  const projects = site.projects;
  const [selected, setSelected] = useState(projects[0]?.id ?? '');
  const [three, setThree] = useState(true);
  const { container, view, available } = useViewer(three, async () => {
    const [{ projectScene }, { cosmosContent }] = await Promise.all([import('../../engine/viewers/projectScene'), import('../../engine/cosmos/content')]);
    return (element: HTMLElement, motion: boolean) => projectScene(element, cosmosContent(), { motion, onPick: setSelected });
  });
  useEffect(() => { view?.select(selected); }, [view, selected]);
  const project = projects.find((p) => p.id === selected);
  if (!project) return <p>No projects to show yet.</p>;

  return (
    <div className="instrument">
      <div className="toolbar"><ViewSwitch three={three} onChange={setThree} available={available} /><span>Each star is a project. Its planets are the parts of that project.</span></div>
      <div className="split">
        <div className="stage">
          <div ref={container} className="stage__3d" hidden={!three || !available} />
          {(!view || !three) && (
            <svg className="stage__flat" viewBox="0 0 600 440" role="img" aria-label={`Orrery of ${project.title} and its ${project.components.length} components`}>
              <circle className="sun" cx={300} cy={220} r={13} />
              {orreryLayout(project.components.length).map((p, i) => {
                const name = project.components[i]!.name;
                return (
                  <g key={name}>
                    <ellipse className="orbit" cx={300} cy={220} rx={p.rx} ry={p.ry} />
                    <circle className="planet" cx={p.x} cy={p.y} r={6} />
                    <text x={p.x} y={p.labelY} textAnchor="middle">{name}</text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>
        <div>
          <ul className="pick-list">
            {projects.map((p) => (
              <li key={p.id}><button type="button" aria-pressed={p.id === selected} onClick={() => setSelected(p.id)}><span>{p.title}</span>{p.status && <small>{STATUS_LABEL[p.status]}</small>}</button></li>
            ))}
          </ul>
          <div className="detail" aria-live="polite">
            <h3>{project.title} <Template show={project.template} /></h3>
            <p>{project.summary}</p>
            {project.areaIds.length > 0 && <p>{project.areaIds.map((a) => areaById(a)?.name).filter(Boolean).join(', ')}</p>}
            <a href={href(`/projects/${project.id}/`)}>Read about {project.title}</a>
          </div>
        </div>
      </div>
    </div>
  );
}
