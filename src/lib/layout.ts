import { createRng, hashString } from './rng';
import { clamp, round2 } from './math';
import type { Project, Publication, ResearchArea, SkillCluster, Track } from '../data/types';

export interface GraphNode { id: string; name: string; cluster: string; x: number; y: number }
export interface GraphLink { source: string; target: string; weight: number }
export interface SkillGraphData {
  width: number; height: number;
  nodes: GraphNode[]; links: GraphLink[];
  clusters: { id: string; name: string; x: number; y: number; r: number; labelY: number }[];
}

/** Deterministic layout: each cluster on a ring under its title, skills evenly around it from the top. */
export function skillGraph(clusters: readonly SkillCluster[], projects: readonly Project[]): SkillGraphData {
  // Five or more clusters need a third column to stay readable without growing taller.
  const columns = clusters.length > 4 ? 3 : clusters.length > 1 ? 2 : 1;
  const width = columns === 3 ? 1120 : 960, height = 640;
  const rows = Math.max(1, Math.ceil(clusters.length / columns));
  const nodes: GraphNode[] = [];
  const centres = clusters.map((c, i) => {
    const x = (width / columns) * ((i % columns) + 0.5);
    // Shifted down to leave the top of each cell for the cluster title.
    const y = (height / rows) * (Math.floor(i / columns) + 0.5) + 16;
    const r = Math.min(width / columns, height / rows) * 0.29;
    c.skills.forEach((s, k) => {
      const a = -Math.PI / 2 + (k / c.skills.length) * Math.PI * 2;
      // Horizontal stretch leaves room for labels.
      nodes.push({ id: s.id, name: s.name, cluster: c.id, x: round2(x + Math.cos(a) * r * 1.3), y: round2(y + Math.sin(a) * r) });
    });
    return { id: c.id, name: c.name, x: round2(x), y: round2(y), r: round2(r), labelY: round2(y - r - 38) };
  });
  const present = new Set(nodes.map((n) => n.id));
  const weights = new Map<string, GraphLink>();
  for (const p of projects) {
    const used = p.skillIds.filter((s) => present.has(s));
    for (let i = 0; i < used.length; i++) for (let j = i + 1; j < used.length; j++) {
      const [source, target] = [used[i]!, used[j]!].sort() as [string, string];
      const key = `${source}|${target}`;
      weights.set(key, { source, target, weight: (weights.get(key)?.weight ?? 0) + 1 });
    }
  }
  return { width, height, nodes, links: [...weights.values()], clusters: centres };
}

export interface ConstellationData {
  width: number; height: number;
  stars: { id: string; x: number; y: number; magnitude: number }[];
  lines: { source: string; target: string; areaId: string }[];
}

/**
 * Stars sit near the centre of their first research area. Lines follow one chain per
 * area, which reads as a constellation instead of a fully connected tangle.
 */
export function constellationLayout(publications: readonly Publication[], areas: readonly ResearchArea[]): ConstellationData {
  const width = 960, height = 560;
  const anchor = (id: string) => {
    const i = Math.max(0, areas.findIndex((a) => a.id === id));
    const a = (i / Math.max(1, areas.length)) * Math.PI * 2 - Math.PI * 0.75;
    return { x: width / 2 + Math.cos(a) * width * 0.28, y: height / 2 + Math.sin(a) * height * 0.3 };
  };
  const placed: ConstellationData['stars'] = [];
  for (const p of publications) {
    const rng = createRng(hashString(p.id));
    const home = anchor(p.areaIds[0] ?? '');
    let best = { x: home.x, y: home.y, gap: -1 };
    for (let attempt = 0; attempt < 120; attempt++) {
      const spread = 40 + attempt * 2;
      const x = clamp(home.x + (rng() - 0.5) * spread * 2.6, 30, width - 30);
      const y = clamp(home.y + (rng() - 0.5) * spread * 1.8, 30, height - 30);
      const gap = placed.reduce((m, s) => Math.min(m, Math.hypot(s.x - x, s.y - y)), Infinity);
      if (gap > best.gap) best = { x, y, gap };
      if (gap > 56) break;
    }
    placed.push({ id: p.id, x: round2(best.x), y: round2(best.y), magnitude: p.type === 'journal' || p.type === 'thesis' ? 1 : 0 });
  }
  const lines = areas.flatMap((area) => {
    const members = publications.filter((p) => p.areaIds.includes(area.id));
    return members.slice(1).map((p, i) => ({ source: members[i]!.id, target: p.id, areaId: area.id }));
  });
  return { width, height, stars: placed, lines };
}

export const TRACKS: readonly Track[] = ['education', 'research', 'engineering'];

export interface OrbitPoint { id: string; track: Track; progress: number; x: number; y: number }

/** Concentric elliptical arcs, one per track; angle encodes chronological order. */
export function orbitLayout(items: readonly { id: string; date: string | null; track: Track }[]) {
  const width = 960, height = 420;
  const centre = { x: width / 2, y: height - 20 };
  const radii: Record<Track, { rx: number; ry: number }> = {
    education: { rx: 200, ry: 150 }, research: { rx: 320, ry: 250 }, engineering: { rx: 440, ry: 350 },
  };
  // Undated items keep their listed order after all dated ones.
  const ordered = items.map((item, order) => ({ item, order }))
    .sort((a, b) => (a.item.date ?? '9999').localeCompare(b.item.date ?? '9999') || a.order - b.order);
  const points: OrbitPoint[] = ordered.map(({ item }, i) => {
    const progress = ordered.length === 1 ? 0.5 : i / (ordered.length - 1);
    const a = Math.PI * (0.93 - 0.86 * progress);
    const r = radii[item.track];
    return { id: item.id, track: item.track, progress, x: round2(centre.x + Math.cos(a) * r.rx), y: round2(centre.y - Math.sin(a) * r.ry) };
  });
  return { width, height, centre, radii, points };
}

/**
 * Flat view of one planetary system: component planets on widening orbits in a 600×440 plate.
 * Planets alternate above and below the star, so each label gets its own row.
 */
export function orreryLayout(count: number) {
  const lift = 0.75; // Height on the orbit, as a fraction of its vertical radius.
  const reach = Math.sqrt(1 - lift * lift);
  return Array.from({ length: count }, (_, i) => {
    const ry = 42 + i * (160 / Math.max(1, count));
    const rx = ry * 1.35;
    const side = i % 4 < 2 ? 1 : -1;
    const up = i % 2 === 0 ? -1 : 1;
    const y = 220 + up * ry * lift;
    return { rx: round2(rx), ry: round2(ry), x: round2(300 + side * rx * reach), y: round2(y), labelY: round2(y + (up < 0 ? -12 : 21)) };
  });
}
