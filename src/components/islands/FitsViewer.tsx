import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { PlateCanvas } from '../ui/PlateCanvas';
import { useNearOrIdle } from '../ui/hooks';
import { encodeFits, parseFits, pixelToWorld, type FitsImage } from '../../lib/fits';
import { histogram, percentileLimits, type ColormapName, type Stretch } from '../../lib/stretch';
import { makeScene } from '../../lib/sentinel/synth';

const MAX_BYTES = 200 * 1024 * 1024;

export function sampleFits(): ArrayBuffer {
  const scene = makeScene(1054);
  return encodeFits({
    width: scene.size, height: scene.size, data: scene.science, bitpix: -32,
    cards: [
      ['OBJECT', 'SYNTHETIC FIELD'], ['BUNIT', 'electron'], ['ORIGIN', 'Browser-generated demo'],
      ['CTYPE1', 'RA---TAN'], ['CTYPE2', 'DEC--TAN'], ['CUNIT1', 'deg'], ['CUNIT2', 'deg'],
      ['CRPIX1', 64.5], ['CRPIX2', 64.5], ['CRVAL1', 150.1], ['CRVAL2', 2.2], ['CDELT1', -0.000111], ['CDELT2', 0.000111],
    ],
  });
}

function sexagesimal(ra: number, dec: number): string {
  const part = (v: number, digits: number) => {
    const total = Math.round(Math.abs(v) * 3600 * 10 ** digits) / 10 ** digits;
    const a = Math.floor(total / 3600), b = Math.floor((total % 3600) / 60), c = total - a * 3600 - b * 60;
    return `${String(a).padStart(2, '0')}:${String(b).padStart(2, '0')}:${c.toFixed(digits).padStart(digits + 3, '0')}`;
  };
  return `${part(ra / 15, 2)} ${dec < 0 ? '−' : '+'}${part(dec, 1)}`;
}

/** Reads FITS images locally in the browser. Files are never uploaded anywhere. */
export default function FitsViewer() {
  const root = useRef<HTMLDivElement>(null);
  const near = useNearOrIdle(root);
  const [file, setFile] = useState<{ name: string; image: FitsImage } | null>(null);
  const [error, setError] = useState('');
  const [stretch, setStretch] = useState<Stretch>('asinh');
  const [map, setMap] = useState<ColormapName>('grey');
  const [low, setLow] = useState(1);
  const [high, setHigh] = useState(99.5);
  const [zoom, setZoom] = useState(1);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [filter, setFilter] = useState('');
  const [dragging, setDragging] = useState(false);

  const show = (name: string, buffer: ArrayBuffer) => {
    try {
      const image = parseFits(buffer);
      setFile({ name, image });
      setCursor({ x: image.width >> 1, y: image.height >> 1 });
      setZoom(1);
      setError('');
    } catch (e) { setError(`Could not open ${name}. ${(e as Error).message}`); }
  };
  const showSample = () => show('synthetic-field.fits', sampleFits());
  useEffect(() => { if (near && !file) showSample(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [near]);

  const open = async (f: File | undefined) => {
    if (!f) return;
    if (/\.(gz|fz)$/i.test(f.name)) return setError(`Could not open ${f.name}. Decompress it first; compressed FITS is not supported.`);
    if (f.size > MAX_BYTES) return setError(`Could not open ${f.name}. The limit is 200 MB.`);
    try { show(f.name, await f.arrayBuffer()); }
    catch { setError(`Could not read ${f.name} from disk.`); }
  };
  const choose = (e: ChangeEvent<HTMLInputElement>) => { void open(e.target.files?.[0]); e.target.value = ''; };
  const drop = (e: DragEvent) => { e.preventDefault(); setDragging(false); void open(e.dataTransfer.files[0]); };

  const image = file?.image;
  const limits = useMemo<[number, number]>(() => (image ? percentileLimits(image.data, low, high) : [0, 1]), [image, low, high]);
  const bins = useMemo(() => {
    if (!image) return [];
    const [lo, hi] = percentileLimits(image.data, 0.2, 99.8);
    return histogram(image.data, 64, lo, hi);
  }, [image]);
  const histRange = useMemo<[number, number]>(() => (image ? percentileLimits(image.data, 0.2, 99.8) : [0, 1]), [image]);

  const download = () => {
    const url = URL.createObjectURL(new Blob([sampleFits()], { type: 'application/fits' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'synthetic-field.fits'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const value = image ? image.data[cursor.y * image.width + cursor.x] : undefined;
  const world = image ? pixelToWorld(image.header, cursor.x, cursor.y) : null;
  const peak = Math.max(1, ...bins);
  const at = (v: number) => Math.min(100, Math.max(0, ((v - histRange[0]) / (histRange[1] - histRange[0] || 1)) * 100));
  const cards = image?.cards.filter((c) => c.toLowerCase().includes(filter.toLowerCase())) ?? [];

  return (
    <div ref={root} className={`instrument fits${dragging ? ' is-dragging' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={drop}>
      <div className="toolbar">
        <label className="button file">Open a FITS file<input type="file" accept=".fits,.fit,.fts" onChange={choose} /></label>
        <button type="button" className="button button--quiet" onClick={showSample}>Show sample</button>
        <button type="button" className="button button--quiet" onClick={download}>Download sample</button>
        <span>You can also drop a file here. It stays on your device.</span>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {!image ? <p role="status">The sample image appears here when JavaScript is available.</p> : (
        <div className="fits__layout">
          <div>
            <div className="fits__frame">
              <div style={{ width: `${zoom * 100}%` }}>
                <PlateCanvas data={image.data} width={image.width} height={image.height} limits={limits} stretch={stretch} map={map} originBottom
                  cursor={cursor} onPick={(x, y) => setCursor({ x, y })} keyStep={Math.max(1, Math.round(image.width / 256))} label={`Image ${file!.name}`} />
              </div>
            </div>
            <dl className="readout readout--row" aria-live="polite">
              <div><dt>Pixel</dt><dd>{cursor.x + 1}, {cursor.y + 1}</dd></div>
              <div><dt>Value</dt><dd>{value === undefined || !Number.isFinite(value) ? 'blank' : Number(value.toPrecision(6))} {String(image.header.get('BUNIT') ?? '')}</dd></div>
              <div><dt>RA, Dec</dt><dd>{world ? sexagesimal(world.ra, world.dec) : 'no supported WCS'}</dd></div>
            </dl>
          </div>
          <div className="fits__side">
            <p className="file-name">{file!.name}: {image.width} × {image.height}, BITPIX {image.bitpix}{image.extraPlanes > 0 ? `, first of ${image.extraPlanes + 1} planes` : ''}</p>
            <div className="control-row">
              <label>Stretch<select value={stretch} onChange={(e) => setStretch(e.target.value as Stretch)}><option value="linear">Linear</option><option value="sqrt">Square root</option><option value="log">Logarithmic</option><option value="asinh">Asinh</option></select></label>
              <label>Colour map<select value={map} onChange={(e) => setMap(e.target.value as ColormapName)}><option value="grey">Grey</option><option value="inverted">Inverted</option><option value="viridis">Viridis</option><option value="heat">Heat</option></select></label>
              <label>Zoom<select value={zoom} onChange={(e) => setZoom(Number(e.target.value))}><option value={1}>Fit</option><option value={2}>2×</option><option value={4}>4×</option></select></label>
            </div>
            <div className="control"><label htmlFor="fits-black">Black point <output>{low.toFixed(1)} percentile</output></label><input id="fits-black" type="range" min={0} max={50} step={0.5} value={low} onChange={(e) => setLow(Number(e.target.value))} /></div>
            <div className="control"><label htmlFor="fits-white">White point <output>{high.toFixed(1)} percentile</output></label><input id="fits-white" type="range" min={90} max={100} step={0.1} value={high} onChange={(e) => setHigh(Number(e.target.value))} /></div>
            <figure className="histogram">
              <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={`Pixel value histogram. Display limits ${limits[0].toPrecision(4)} to ${limits[1].toPrecision(4)}.`}>
                {bins.map((b, i) => { const h = (Math.log1p(b) / Math.log1p(peak)) * 38; return <rect key={i} x={(i / 64) * 100} y={40 - h} width={1.2} height={h} />; })}
                <line x1={at(limits[0])} x2={at(limits[0])} y1={0} y2={40} /><line x1={at(limits[1])} x2={at(limits[1])} y1={0} y2={40} />
              </svg>
              <figcaption>Pixel counts on a logarithmic scale. Lines mark {limits[0].toPrecision(4)} and {limits[1].toPrecision(4)}.</figcaption>
            </figure>
            <details>
              <summary>Header, {image.cards.length} records</summary>
              <label>Filter records<input type="text" value={filter} onChange={(e) => setFilter(e.target.value)} /></label>
              <pre tabIndex={0}>{cards.join('\n') || 'No record matches.'}</pre>
            </details>
          </div>
        </div>
      )}
    </div>
  );
}
