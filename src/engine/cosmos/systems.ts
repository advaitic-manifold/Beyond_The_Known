import * as THREE from 'three';
import { createRng, gaussian, hashString, type Rng } from '../../lib/rng';
import { STATIONS } from '../../lib/journey';
import { TRACKS } from '../../lib/layout';
import type { TierSettings } from '../../lib/quality';
import { additive, ellipse, emptyPoints, glow, pushPoint, rgb, segments, starPoints, type PointData } from '../materials';
import { bodyShader, galaxyShader, nebulaShader, plateShader } from '../shaders/glsl';
import type { CosmosContent, PickInfo } from './content';

export interface SystemContext {
  settings: TierSettings;
  content: CosmosContent;
  seed: number;
  /** Shared uniforms updated once per frame by the engine. */
  time: THREE.IUniform<number>;
  scale: THREE.IUniform<number>;
}

export interface Pickable { object: THREE.Object3D; radius: number; info: PickInfo }

export interface CosmicSystem {
  group: THREE.Group;
  pickables: Pickable[];
  update?: (time: number) => void;
}

/** Approximate colours along the stellar sequence, weighted towards cooler stars. */
const STAR_COLORS = ['#a9c2ff', '#cfdcff', '#f4f2ee', '#fff0cf', '#ffd9a8', '#ffbe92'];

function starColor(rng: Rng) {
  return rgb(STAR_COLORS[Math.min(STAR_COLORS.length - 1, Math.floor(Math.pow(rng(), 0.8) * STAR_COLORS.length))]!);
}

export function starfield(ctx: SystemContext) {
  const rng = createRng(ctx.seed);
  const far = emptyPoints(), field = emptyPoints();
  const total = ctx.settings.stars;
  // Distant shell: follows the camera, so it barely shows parallax.
  for (let i = 0; i < total * 0.45; i++) {
    const z = rng() * 2 - 1, a = rng() * Math.PI * 2, s = Math.sqrt(1 - z * z);
    // Concentrate a third of the shell into an inclined band, like a galactic plane.
    let y = z;
    if (i % 3 === 0) y = gaussian(rng) * 0.09 + Math.cos(a) * s * 0.35;
    const length = Math.hypot(s * Math.cos(a), y, s * Math.sin(a)) || 1;
    const k = 700 / length;
    pushPoint(far, [s * Math.cos(a) * k, y * k, s * Math.sin(a) * k], starColor(rng), 1.2 + Math.pow(rng(), 6) * 4.5);
  }
  // Foreground volume along the whole route: this is what streams past while travelling.
  const end = STATIONS[STATIONS.length - 1]!.origin[2] - 220;
  for (let i = 0; i < total * 0.55; i++) {
    pushPoint(field, [(rng() - 0.5) * 460, (rng() - 0.5) * 260, 160 + rng() * (end - 160)], starColor(rng), 0.35 + Math.pow(rng(), 5) * 1.6);
  }
  const farPoints = starPoints(far, ctx.time, ctx.scale, 0.85);
  const fieldPoints = starPoints(field, ctx.time, ctx.scale, 0.9);
  farPoints.frustumCulled = false;
  return { far: farPoints, field: fieldPoints };
}

export function nebulae(ctx: SystemContext) {
  const rng = createRng(ctx.seed + 17);
  const palette: [string, string][] = [['#2d4f9e', '#7c4a8c'], ['#1f6f7d', '#2d4f9e'], ['#8a3f5e', '#a5703f'], ['#3b3f8f', '#2a7a86']];
  const places = [0, 2, 3, 5, 7, 9, 11, 1];
  return places.slice(0, ctx.settings.nebulae).map((stationIndex, i) => {
    const o = STATIONS[stationIndex]!.origin;
    const [a, b] = palette[i % palette.length]!;
    const size = 190 + rng() * 120;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      additive(nebulaShader, {
        uTime: ctx.time, uSeed: { value: rng() * 40 }, uOpacity: { value: 0.42 },
        uColorA: { value: rgb(a) }, uColorB: { value: rgb(b) }, uSize: { value: new THREE.Vector2(size, size * 0.75) },
      }, { OCTAVES: ctx.settings.nebulaOctaves }),
    );
    mesh.position.set(o[0] + (rng() - 0.3) * 90, o[1] + (rng() - 0.5) * 50, o[2] - 95);
    mesh.frustumCulled = false;
    return { mesh, station: stationIndex };
  });
}

export function galaxy(ctx: SystemContext, count: number, radius: number, tint: string, seed: number, arms = 2) {
  const rng = createRng(seed);
  const orbit: number[] = [], color: number[] = [], position: number[] = [];
  const core = rgb('#ffe2b4'), arm = rgb(tint), knot = rgb('#e58aa6');
  for (let i = 0; i < count; i++) {
    const bulge = i < count * 0.22;
    const r = bulge ? Math.abs(gaussian(rng)) * radius * 0.11 : radius * (0.08 + Math.pow(rng(), 0.75) * 0.92);
    // Logarithmic spiral: arm angle grows with the logarithm of radius.
    const spiral = Math.log(r / radius + 0.08) * 3.6;
    const angle = bulge ? rng() * Math.PI * 2 : (Math.floor(rng() * arms) / arms) * Math.PI * 2 + spiral + gaussian(rng) * 0.3;
    const height = gaussian(rng) * radius * (bulge ? 0.055 : 0.018);
    const hii = !bulge && rng() < 0.025;
    const c = bulge ? core : hii ? knot : core.clone().lerp(arm, Math.min(1, (r / radius) * 1.9));
    orbit.push(r, angle, height, (hii ? 1.7 : 0.42 + Math.pow(rng(), 4) * 1.1) * Math.max(0.6, radius / 24));
    color.push(c.x, c.y, c.z);
    position.push(0, 0, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('aOrbit', new THREE.Float32BufferAttribute(orbit, 4));
  g.setAttribute('aColor', new THREE.Float32BufferAttribute(color, 3));
  const points = new THREE.Points(g, additive(galaxyShader, { uTime: ctx.time, uScale: ctx.scale, uRadius: { value: radius }, uOpacity: { value: 0.78 } }));
  points.frustumCulled = false;
  return points;
}

function pickTarget(parent: THREE.Object3D, at: [number, number, number]) {
  const o = new THREE.Object3D();
  o.position.set(...at);
  parent.add(o);
  return o;
}

function body(radius: number, color: string, light: THREE.Vector3) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(radius, 20, 14),
    new THREE.ShaderMaterial({ ...bodyShader, uniforms: { uColor: { value: rgb(color) }, uLight: { value: light } } }),
  );
}

function newSystem(index: number): CosmicSystem {
  const group = new THREE.Group();
  group.position.set(...STATIONS[index]!.origin);
  return { group, pickables: [] };
}

function home(ctx: SystemContext): CosmicSystem {
  const s = newSystem(0);
  const disc = galaxy(ctx, ctx.settings.galaxyParticles, 31, '#8fb0ff', ctx.seed + 3, 3);
  const tilt = new THREE.Group();
  tilt.rotation.set(0.12, 0, -0.16);
  tilt.add(disc, glow('#ffdca8', 13, 0.5));
  s.group.add(tilt);
  s.pickables.push({ object: pickTarget(s.group, [0, 0, 0]), radius: 9, info: { id: 'core', station: 'home', title: 'Galactic core', text: 'The bright ring is drawn by a point-mass lens shader placed in front of the core.', path: '#about' } });
  return s;
}

function about(ctx: SystemContext): CosmicSystem {
  const s = newSystem(1);
  const a = glow('#93b4ff', 12, 1, 1), b = glow('#e6bd78', 9, 1, 1);
  s.group.add(a, b, ellipse(12, 12, ctx.time, '#6f86bd', 0.25), ellipse(18, 18, ctx.time, '#8a7350', 0.2));
  s.update = (t) => {
    // Distances from the barycentre are inversely proportional to mass (3 : 2).
    a.position.set(Math.cos(t * 0.22) * 12, 0, Math.sin(t * 0.22) * 12);
    b.position.set(-Math.cos(t * 0.22) * 18, 0, -Math.sin(t * 0.22) * 18);
  };
  s.update(0);
  return s;
}

function research(ctx: SystemContext): CosmicSystem {
  const s = newSystem(2);
  const areas = ctx.content.areas;
  areas.forEach((area, i) => {
    const a = (i / areas.length) * Math.PI * 2 + 0.5;
    const holder = new THREE.Group();
    holder.position.set(Math.cos(a) * 27, Math.sin(i * 2.3) * 7, Math.sin(a) * 18);
    holder.rotation.set(0.35 * Math.sin(i * 1.7), 0, 0.4 * Math.cos(i * 2.1));
    holder.add(galaxy(ctx, Math.round(ctx.settings.galaxyParticles * 0.2), 12, area.color, hashString(area.id), 2 + (i % 2)));
    s.group.add(holder);
    s.pickables.push({ object: holder, radius: 8, info: { id: area.id, station: 'research', title: area.name, text: area.summary, path: `#area-${area.id}` } });
  });
  return s;
}

function plateTexture(n: number, seed: number, kind: number) {
  const rng = createRng(seed);
  const data = new Uint8Array(n * n * 4);
  const sources = Array.from({ length: 26 }, () => ({ x: rng() * n, y: rng() * n, f: 0.25 + rng() * rng() }));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0.05 + rng() * 0.06;
    for (const p of sources) v += p.f * Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / (kind > 2 ? 14 : 3));
    if (kind === 2 || kind > 3) v = 0.04 + rng() * 0.05 + Math.exp(-((x - n * 0.66) ** 2 + (y - n * 0.4) ** 2) / 8);
    const i = (y * n + x) * 4, c = Math.min(1, v);
    data.set(kind > 2 ? [c * 255, c * c * 200, c * 110, 255] : [c * 190, c * 215, c * 255, 255], i);
  }
  const texture = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Schematic stack of data products along the line of sight (illustrative textures). */
function sentinel(ctx: SystemContext): CosmicSystem {
  const s = newSystem(3);
  const names = ['Reference image', 'Science image', 'Difference image', 'Feature response', 'Anomaly map'];
  const stack = new THREE.Group();
  names.forEach((name, i) => {
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(19, 19),
      new THREE.ShaderMaterial({ ...plateShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uMap: { value: plateTexture(64, ctx.seed + (i < 2 ? 5 : 5 + i), i) }, uOpacity: { value: 0.82 } } }),
    );
    plate.position.set((i - 2) * 2.4, (i - 2) * 0.9, (2 - i) * 7);
    stack.add(plate);
    s.pickables.push({ object: pickTarget(plate, [-8, 8, 0]), radius: 4, info: { id: `plate-${i}`, station: 'sentinel', title: name, text: 'An illustrative layer. The working computation is in the Cosmic Sentinel laboratory.', path: '#sentinel' } });
  });
  const rays: number[] = [];
  for (const [x, y] of [[-9.5, -9.5], [9.5, -9.5], [-9.5, 9.5], [9.5, 9.5]] as const) rays.push(x - 4.8, y - 1.8, 14, x + 4.8, y + 1.8, -14);
  stack.add(segments(rays, ctx.time, '#5f7fc4', 0.22, 0.6));
  stack.rotation.y = 0.5;
  s.group.add(stack);
  return s;
}

function models(ctx: SystemContext): CosmicSystem {
  const s = newSystem(4);
  const rng = createRng(ctx.seed + 41);
  const layers = ctx.content.layers;
  const data: PointData = emptyPoints(), links: number[] = [];
  let previous: [number, number, number][] = [];
  layers.forEach((layer, i) => {
    const x = (i - (layers.length - 1) / 2) * 5.6;
    const color = rgb(layer.kind === 'attention' ? '#e6bd78' : layer.kind === 'fusion' ? '#e08a72' : '#93b4ff');
    const nodes = Array.from({ length: layer.nodes }, (_, k): [number, number, number] => {
      const a = k * 2.39996, r = Math.sqrt((k + 0.5) / layer.nodes) * (3 + layer.nodes * 0.18);
      return [x, Math.sin(a) * r, Math.cos(a) * r];
    });
    nodes.forEach((p) => pushPoint(data, p, color, 1.5));
    for (const p of nodes) if (previous.length) for (let j = 0; j < 2; j++) links.push(...previous[Math.floor(rng() * previous.length)]!, ...p);
    previous = nodes;
    s.pickables.push({ object: pickTarget(s.group, [x, 0, 0]), radius: 2.6, info: { id: layer.id, station: 'models', title: layer.name, text: `${layer.description} Output: ${layer.shape}.`, path: '#models' } });
  });
  s.group.add(segments(links, ctx.time, '#4d6cb0', 0.1, 0.55), starPoints(data, ctx.time, ctx.scale));
  return s;
}

function projects(ctx: SystemContext): CosmicSystem {
  const s = newSystem(5);
  const list = ctx.content.projects;
  const moving: { mesh: THREE.Object3D; a: number; speed: number; phase: number }[] = [];
  list.forEach((project, i) => {
    const holder = new THREE.Group();
    const ring = list.length === 1 ? 0 : 25;
    const angle = (i / list.length) * Math.PI * 2 + 0.25;
    holder.position.set(Math.cos(angle) * ring, Math.sin(i * 1.9) * 4, Math.sin(angle) * ring * 0.7);
    holder.rotation.z = 0.18 * Math.sin(i * 3.1);
    const color = ctx.content.areas.find((a) => a.id === project.areaId)?.color ?? '#e9e6dc';
    holder.add(glow(color, project.flagship ? 11 : 7.5, 1, project.flagship ? 1 : 0));
    const light = new THREE.Vector3(...STATIONS[5]!.origin).add(holder.position);
    project.components.forEach((_, k) => {
      const a = 3.4 + k * 1.45;
      holder.add(ellipse(a, a, ctx.time, '#7186b8', 0.16));
      const planet = body(0.34 + ((k * 7) % 3) * 0.11, k % 2 ? '#8fa6d8' : color, light);
      holder.add(planet);
      // Kepler's third law: angular speed falls as a^-1.5.
      moving.push({ mesh: planet, a, speed: 3.2 / Math.pow(a, 1.5), phase: k * 2.1 + i });
    });
    s.group.add(holder);
    s.pickables.push({ object: holder, radius: 5, info: { id: project.id, station: 'projects', title: project.title, text: project.summary, path: `projects/${project.id}/` } });
  });
  s.update = (t) => { for (const m of moving) m.mesh.position.set(Math.cos(m.phase + t * m.speed) * m.a, 0, Math.sin(m.phase + t * m.speed) * m.a); };
  s.update(0);
  return s;
}

function publications(ctx: SystemContext): CosmicSystem {
  const s = newSystem(6);
  const { constellation } = ctx.content;
  const data = emptyPoints(), lines: number[] = [];
  const place = (id: string): [number, number, number] => {
    const p = constellation.stars.find((x) => x.id === id)!;
    return [(p.x / constellation.width - 0.5) * 58, (0.5 - p.y / constellation.height) * 34, Math.sin(hashString(id) % 100) * 6];
  };
  for (const star of constellation.stars) {
    const p = place(star.id);
    pushPoint(data, p, rgb('#f4f1e8'), star.magnitude ? 5 : 3.4);
    const holder = pickTarget(s.group, p);
    holder.add(glow('#b8ccff', 4.5, 0.55, 1));
    const info = ctx.content.publications.find((x) => x.id === star.id);
    s.pickables.push({ object: holder, radius: 2.4, info: { id: star.id, station: 'publications', title: info?.title ?? star.id, text: 'A publication. Lines join entries that share a research area.', path: '#publications' } });
  }
  for (const line of constellation.lines) lines.push(...place(line.source), ...place(line.target));
  s.group.add(segments(lines, ctx.time, '#8aa4e0', 0.34), starPoints(data, ctx.time, ctx.scale));
  return s;
}

function skills(ctx: SystemContext): CosmicSystem {
  const s = newSystem(7);
  const graph = ctx.content.skills;
  const rng = createRng(ctx.seed + 71);
  const data = emptyPoints(), lines: number[] = [];
  const clusterColor = ['#93b4ff', '#e6bd78', '#7fc8bd', '#e08a72'];
  const at = new Map<string, [number, number, number]>();
  for (const n of graph.nodes) {
    const k = graph.clusters.findIndex((c) => c.id === n.cluster);
    const p: [number, number, number] = [(n.x / graph.width - 0.5) * 46, (0.5 - n.y / graph.height) * 32, Math.sin(k * 2.2) * 7 + (rng() - 0.5) * 5];
    at.set(n.id, p);
    const color = rgb(clusterColor[Math.max(0, k) % clusterColor.length]!);
    pushPoint(data, p, color, 3);
    for (let i = 0; i < 22; i++) pushPoint(data, [p[0] + gaussian(rng) * 1.1, p[1] + gaussian(rng) * 1.1, p[2] + gaussian(rng) * 1.1], color, 0.45);
    s.pickables.push({ object: pickTarget(s.group, p), radius: 1.6, info: { id: n.id, station: 'skills', title: n.name, text: 'A skill. Links join skills used together in a project.', path: '#skills' } });
  }
  for (const l of graph.links) lines.push(...at.get(l.source)!, ...at.get(l.target)!);
  s.group.add(segments(lines, ctx.time, '#7890c8', 0.2, 0.35), starPoints(data, ctx.time, ctx.scale));
  return s;
}

function experienceOrbits(ctx: SystemContext): CosmicSystem {
  const s = newSystem(8);
  s.group.add(glow('#ffe2b4', 9, 0.9, 1));
  const moving: { mesh: THREE.Object3D; a: number; phase: number }[] = [];
  ctx.content.experience.forEach((entry, i) => {
    const a = 9 + i * 7;
    s.group.add(ellipse(a, a * 0.82, ctx.time, '#8fa6d8', 0.3, 0.4));
    const marker = body(1, '#a9bde8', new THREE.Vector3(...STATIONS[8]!.origin));
    s.group.add(marker);
    moving.push({ mesh: marker, a, phase: 0.8 + i * 2.2 });
    s.pickables.push({ object: marker, radius: 2.2, info: { id: entry.id, station: 'experience', title: entry.title, text: entry.summary, path: '#experience' } });
  });
  s.update = (t) => { for (const m of moving) { const a = m.phase + t * (1.1 / Math.pow(m.a, 1.1)); m.mesh.position.set(Math.cos(a) * m.a, 0, Math.sin(a) * m.a * 0.82); } };
  s.update(0);
  return s;
}

function timeline(ctx: SystemContext): CosmicSystem {
  const s = newSystem(9);
  const radius = { education: 11, research: 18, engineering: 25 } as const;
  const colors = { education: '#7fc8bd', research: '#e6bd78', engineering: '#93b4ff' } as const;
  for (const track of TRACKS) s.group.add(ellipse(radius[track], radius[track], ctx.time, colors[track], 0.28, 0.35));
  const items = ctx.content.milestones;
  items.forEach((m, i) => {
    const a = Math.PI * (0.95 - 0.9 * (items.length === 1 ? 0.5 : i / (items.length - 1)));
    const p: [number, number, number] = [Math.cos(a) * radius[m.track], 0, Math.sin(a) * radius[m.track]];
    const holder = pickTarget(s.group, p);
    holder.add(glow(colors[m.track], 4.5, 1, 1));
    s.pickables.push({ object: holder, radius: 2, info: { id: m.id, station: 'timeline', title: m.title, text: m.summary, path: '#timeline' } });
  });
  s.group.add(glow('#fff4de', 6, 0.7));
  return s;
}

function quietField(ctx: SystemContext): CosmicSystem {
  const s = newSystem(10);
  const rng = createRng(ctx.seed + 90);
  const data = emptyPoints();
  // A globular cluster: projected density falls steeply from the centre.
  for (let i = 0; i < ctx.settings.stars * 0.12; i++) {
    const r = 13 * Math.pow(rng(), 2.2), z = rng() * 2 - 1, a = rng() * Math.PI * 2, k = Math.sqrt(1 - z * z);
    pushPoint(data, [r * k * Math.cos(a), r * z, r * k * Math.sin(a)], starColor(rng), 0.4 + rng() * rng());
  }
  s.group.add(starPoints(data, ctx.time, ctx.scale));
  return s;
}

function contact(ctx: SystemContext): CosmicSystem {
  const s = newSystem(11);
  s.group.add(glow('#e6bd78', 10, 1, 1));
  const rings = Array.from({ length: 5 }, () => ellipse(1, 1, ctx.time, '#c9a56c', 0.4));
  rings.forEach((r) => { r.rotation.x = Math.PI / 2; s.group.add(r); });
  s.update = (t) => rings.forEach((r, i) => {
    const phase = (t * 0.09 + i / rings.length) % 1;
    r.scale.setScalar(2 + phase * 28);
    (r.material as THREE.ShaderMaterial).uniforms.uOpacity!.value = 0.45 * (1 - phase);
  });
  s.update(0);
  return s;
}

/** One builder per station, in station order. */
export const SYSTEM_BUILDERS = [home, about, research, sentinel, models, projects, publications, skills, experienceOrbits, timeline, quietField, contact];
