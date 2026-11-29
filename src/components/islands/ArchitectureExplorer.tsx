import { useEffect, useState } from 'react';
import { modelShapes, SENTINEL_CONFIG } from '../../lib/architecture';
import { useViewer } from '../ui/hooks';
import { ViewSwitch } from '../ui/ViewSwitch';

const layers = modelShapes(SENTINEL_CONFIG);

export default function ArchitectureExplorer() {
  const [selected, setSelected] = useState('transformer');
  const [three, setThree] = useState(true);
  const { container, view, available } = useViewer(three, async () => {
    const { architectureScene } = await import('../../engine/viewers/architectureScene');
    return (element: HTMLElement, motion: boolean) => architectureScene(element, layers, { motion, onPick: setSelected });
  });
  useEffect(() => { view?.select(selected); }, [view, selected]);
  const layer = layers.find((l) => l.id === selected)!;

  return (
    <div className="instrument">
      <div className="toolbar"><ViewSwitch three={three} onChange={setThree} available={available} /><span>Select a layer below or in the view.</span></div>
      <div className="split">
        <div className="stage">
          <div ref={container} className="stage__3d" hidden={!three || !available} />
          {(!view || !three) && (
            <svg className="stage__flat stack" viewBox={`0 0 ${layers.length * 90 + 20} 220`} role="img" aria-label="Diagram of the reference architecture, from image stack to evidence report">
              {layers.map((l, i) => {
                const dims = l.shape.split(' × ').map(Number);
                const h = dims.length === 3 ? 30 + Math.log2(dims[2]!) * 18 : 110;
                return (
                  <g key={l.id} className={l.id === selected ? 'node node--active' : 'node'} onClick={() => setSelected(l.id)}>
                    {i > 0 && <line x1={i * 90 - 24} x2={i * 90 + 20} y1={110} y2={110} />}
                    <rect x={i * 90 + 20} y={110 - h / 2} width={46} height={h} rx={3} />
                    <text x={i * 90 + 43} y={205} textAnchor="middle">{i + 1}</text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>
        <div>
          <ol className="pick-list">
            {layers.map((l) => (
              <li key={l.id}><button type="button" aria-pressed={l.id === selected} onClick={() => setSelected(l.id)}><span>{l.name}</span><small>{l.shape}</small></button></li>
            ))}
          </ol>
          <div className="detail" aria-live="polite"><h3>{layer.name}</h3><p>{layer.description}</p><p>Output shape: {layer.shape}</p></div>
        </div>
      </div>
      <p className="aside">A reference design with illustrative dimensions. No trained weights or performance figures are shown.</p>
    </div>
  );
}
