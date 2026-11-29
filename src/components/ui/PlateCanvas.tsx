import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { colormap, stretchValue, type ColormapName, type Stretch } from '../../lib/stretch';

export interface Marker { x: number; y: number; label: string; active?: boolean }

interface Props {
  data: ArrayLike<number>;
  width: number;
  height: number;
  limits: [number, number];
  stretch?: Stretch;
  map?: ColormapName;
  label: string;
  /** Per-cell weights drawn over the image, row-major, `overlaySide` cells wide. */
  overlay?: number[];
  overlaySide?: number;
  markers?: Marker[];
  /** Selected pixel, drawn as a reticle. */
  cursor?: { x: number; y: number } | null;
  onPick?: (x: number, y: number) => void;
  /** Pixels moved per arrow key press. */
  keyStep?: number;
  /** Astronomical images have row 0 at the bottom; scene arrays here have it at the top. */
  originBottom?: boolean;
}

/** Renders a 2-D array to a canvas with display stretch, overlays and a keyboard cursor. */
export function PlateCanvas({ data, width, height, limits, stretch = 'asinh', map = 'grey', label, overlay, overlaySide, markers, cursor, onPick, keyStep = 1, originBottom = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    canvas.width = width; canvas.height = height;
    const image = context.createImageData(width, height);
    // A lookup table keeps large images responsive while sliders move.
    const lut = Array.from({ length: 256 }, (_, i) => colormap(map, i / 255));
    for (let y = 0; y < height; y++) {
      const row = originBottom ? height - 1 - y : y;
      for (let x = 0; x < width; x++) {
        const v = data[row * width + x]!;
        const o = (y * width + x) * 4;
        const c = Number.isFinite(v) ? lut[Math.round(stretchValue(v, limits[0], limits[1], stretch) * 255)]! : [96, 40, 56];
        image.data[o] = c[0]!; image.data[o + 1] = c[1]!; image.data[o + 2] = c[2]!; image.data[o + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
  }, [data, width, height, limits, stretch, map, originBottom]);

  const flip = (y: number) => (originBottom ? height - 1 - y : y);
  const pick = (event: PointerEvent) => {
    if (!onPick) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = Math.floor(((event.clientX - box.left) / box.width) * width);
    const y = Math.floor(((event.clientY - box.top) / box.height) * height);
    if (x >= 0 && y >= 0 && x < width && y < height) onPick(x, flip(y));
  };
  const key = (event: KeyboardEvent) => {
    const delta: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, originBottom ? 1 : -1], ArrowDown: [0, originBottom ? -1 : 1] };
    const d = delta[event.key];
    if (!d || !onPick) return;
    event.preventDefault();
    const from = cursor ?? { x: width >> 1, y: height >> 1 };
    onPick(Math.min(width - 1, Math.max(0, from.x + d[0] * keyStep)), Math.min(height - 1, Math.max(0, from.y + d[1] * keyStep)));
  };
  const peak = overlay ? Math.max(...overlay, 1e-12) : 1;
  const stroke = Math.max(width, height) / 220;

  return (
    <div
      className={`plate${onPick ? ' plate--pickable' : ''}`}
      style={{ aspectRatio: `${width} / ${height}` }}
      tabIndex={onPick ? 0 : undefined}
      role={onPick ? 'application' : 'img'}
      aria-label={onPick ? `${label}. Use arrow keys to move the cursor.` : label}
      onPointerDown={pick}
      onPointerMove={(e) => { if (e.buttons || e.pointerType === 'mouse') pick(e); }}
      onKeyDown={key}
    >
      <canvas ref={ref} aria-hidden="true" />
      <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        {overlay && overlaySide && overlay.map((w, i) => (
          <rect key={i} x={(i % overlaySide) * (width / overlaySide)} y={Math.floor(i / overlaySide) * (height / overlaySide)}
            width={width / overlaySide} height={height / overlaySide} fill="#e6bd78" fillOpacity={Math.sqrt(Math.max(w, 0) / peak) * 0.72} />
        ))}
        {markers?.map((m) => (
          <g key={m.label} className={m.active ? 'marker marker--active' : 'marker'} strokeWidth={stroke}>
            <circle cx={m.x} cy={flip(m.y)} r={width / 16} />
            <text x={m.x + width / 15} y={flip(m.y) - width / 22} fontSize={width / 17}>{m.label}</text>
          </g>
        ))}
        {cursor && (
          <path className="reticle" strokeWidth={stroke}
            d={`M${cursor.x + 0.5} ${flip(cursor.y) - width / 18}v${width / 30}M${cursor.x + 0.5} ${flip(cursor.y) + 1 + width / 45}v${width / 30}M${cursor.x - width / 18} ${flip(cursor.y) + 0.5}h${width / 30}M${cursor.x + 1 + width / 45} ${flip(cursor.y) + 0.5}h${width / 30}`} />
        )}
      </svg>
    </div>
  );
}
