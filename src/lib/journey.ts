import { clamp, smoothstep, type Vec3 } from './math';

export interface Station {
  id: string;
  label: string;
  /** Where the system for this station sits in scene space. */
  origin: Vec3;
  camera: Vec3;
  target: Vec3;
  /** What the visitor is looking at, shown in the HUD and in observatory mode. */
  note: string;
}

function station(id: string, label: string, origin: Vec3, offset: Vec3, note: string): Station {
  return {
    id, label, origin, note,
    camera: [origin[0] + offset[0], origin[1] + offset[1], origin[2] + offset[2]],
    target: origin,
  };
}

/** Order matches the order of sections on the home page. */
export const STATIONS: readonly Station[] = [
  station('home', 'Home', [0, 0, 0], [0, 26, 62], 'A lensed spiral galaxy: the centre of the map.'),
  station('about', 'About', [-46, 10, -120], [6, 6, 46], 'A binary pair orbiting a common centre of mass.'),
  station('research', 'Research', [20, -6, -250], [0, 22, 74], 'One galaxy for each research area.'),
  station('sentinel', 'Cosmic Sentinel', [-24, 4, -390], [30, 10, 44], 'Observation layers stacked along the line of sight.'),
  station('models', 'Neural constellations', [36, 14, -510], [-8, 4, 52], 'Layers of a network drawn as linked stars.'),
  station('projects', 'Projects', [-30, -12, -640], [0, 24, 60], 'One planetary system for each project.'),
  station('publications', 'Publications', [26, 8, -760], [0, 2, 56], 'Publications as stars joined by shared research areas.'),
  station('skills', 'Skills', [-34, 6, -880], [8, 8, 52], 'Knowledge clusters and the links between them.'),
  station('experience', 'Experience', [24, -8, -1000], [-6, 20, 54], 'Orbits of increasing radius, one per appointment.'),
  station('timeline', 'Timeline', [-18, 0, -1120], [4, 40, 40], 'Research milestones as points on orbital paths.'),
  station('cv', 'CV', [30, 10, -1230], [-4, 4, 44], 'A quiet field before the last stop.'),
  station('contact', 'Contact', [0, 0, -1340], [0, 8, 48], 'A beacon transmitting outward.'),
] as const;

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (3 * p1 - p0 - 3 * p2 + p3) * t3);
}

function sample(index: number, t: number, key: 'camera' | 'target'): Vec3 {
  const at = (i: number) => STATIONS[clamp(i, 0, STATIONS.length - 1)]![key];
  const a = at(index - 1), b = at(index), c = at(index + 1), d = at(index + 2);
  return [0, 1, 2].map((k) => catmullRom(a[k]!, b[k]!, c[k]!, d[k]!, t)) as Vec3;
}

/** Camera pose for a fractional station index; integers land exactly on a station. */
export function cameraAt(position: number): { position: Vec3; target: Vec3 } {
  const u = clamp(position, 0, STATIONS.length - 1);
  const index = Math.min(Math.floor(u), STATIONS.length - 2);
  const t = u - index;
  return { position: sample(index, t, 'camera'), target: sample(index, t, 'target') };
}

export interface SectionMark { station: number; top: number }

/**
 * Converts a scroll offset into a fractional station index. The camera rests while a
 * section is being read and travels during the last 70% of a viewport before the next.
 */
export function journeyPosition(scrollY: number, marks: readonly SectionMark[], viewport: number): number {
  if (marks.length === 0) return 0;
  let current = marks[0]!.station;
  for (let i = 1; i < marks.length; i++) {
    const next = marks[i]!;
    const start = Math.max(marks[i - 1]!.top, next.top - viewport * 0.7);
    if (scrollY >= next.top) { current = next.station; continue; }
    if (scrollY > start) return current + (next.station - current) * smoothstep(start, next.top, scrollY);
    return current;
  }
  return current;
}
