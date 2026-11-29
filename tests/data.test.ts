import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content, visible } from '../src/data';
import { STATIONS } from '../src/lib/journey';
import { skillGraph, constellationLayout, orbitLayout } from '../src/lib/layout';
import { modelShapes } from '../src/lib/architecture';

const ids = (list: readonly { id: string }[]) => list.map((i) => i.id);

test('identifiers are unique and URL safe', () => {
  for (const list of [content.areas, content.projects, content.publications, content.experience, content.milestones, content.clusters.flatMap((c) => c.skills)]) {
    assert.equal(new Set(ids(list)).size, list.length);
    for (const id of ids(list)) assert.match(id, /^[a-z0-9-]+$/);
  }
});

test('every cross reference resolves', () => {
  const areas = new Set(ids(content.areas)), projects = new Set(ids(content.projects));
  const skills = new Set(content.clusters.flatMap((c) => ids(c.skills)));
  for (const p of content.projects) {
    p.areaIds.forEach((a) => assert.ok(areas.has(a), `${p.id} -> area ${a}`));
    p.skillIds.forEach((s) => assert.ok(skills.has(s), `${p.id} -> skill ${s}`));
  }
  for (const p of content.publications) {
    p.areaIds.forEach((a) => assert.ok(areas.has(a), `${p.id} -> area ${a}`));
    p.projectIds.forEach((a) => assert.ok(projects.has(a), `${p.id} -> project ${a}`));
  }
  for (const e of content.experience) e.areaIds.forEach((a) => assert.ok(areas.has(a)));
});

test('at most one project is the flagship', () => {
  assert.ok(content.projects.filter((p) => p.flagship).length <= 1);
});

test('no content states skill percentages or ratings', () => {
  for (const s of content.clusters.flatMap((c) => c.skills)) {
    assert.deepEqual(Object.keys(s).sort(), ['id', 'name', 'note']);
    assert.doesNotMatch(`${s.name} ${s.note}`, /\d+\s?%/);
  }
});

test('template publications make no claims of venue, year or identifier', () => {
  for (const p of content.publications.filter((p) => p.template)) {
    assert.equal(p.year, null); assert.equal(p.doi, undefined); assert.equal(p.arxiv, undefined);
  }
});

test('hiding templates removes every template entry', () => {
  const real = visible(content.projects, false);
  assert.ok(real.every((p) => !p.template));
  assert.equal(visible(content.projects, true).length, content.projects.length);
});

test('every station id is unique', () => {
  assert.equal(new Set(STATIONS.map((s) => s.id)).size, STATIONS.length);
});

// Spacing is checked on fixed inputs of a typical size. Checking it on your own content
// would let a long publication list stop a deployment.
const sampleClusters = Array.from({ length: 4 }, (_, c) => ({
  id: `cluster-${c}`, name: `Cluster ${c}`, summary: '',
  skills: Array.from({ length: 6 }, (_, k) => ({ id: `skill-${c}-${k}`, name: 'Skill', note: '' })),
}));

test('skill graph layout is deterministic, bounded and spaced', () => {
  const projects = [{ ...content.projects[0]!, skillIds: ['skill-0-0', 'skill-1-0'] }];
  const a = skillGraph(sampleClusters, projects), b = skillGraph(sampleClusters, projects);
  assert.deepEqual(a, b);
  assert.ok(a.nodes.every((n) => n.x >= 0 && n.x <= a.width && n.y >= 0 && n.y <= a.height));
  const nodes = new Set(a.nodes.map((n) => n.id));
  assert.ok(a.links.every((l) => nodes.has(l.source) && nodes.has(l.target)));
  for (let i = 0; i < a.nodes.length; i++) for (let j = i + 1; j < a.nodes.length; j++)
    assert.ok(Math.hypot(a.nodes[i]!.x - a.nodes[j]!.x, a.nodes[i]!.y - a.nodes[j]!.y) > 24, `${a.nodes[i]!.id} overlaps ${a.nodes[j]!.id}`);
});

test('skills used by the same project are linked', () => {
  const clusters = [{ id: 'c', name: 'C', summary: '', skills: [{ id: 'one', name: 'One', note: '' }, { id: 'two', name: 'Two', note: '' }], template: false }];
  const graph = skillGraph(clusters, [{ ...content.projects[0]!, skillIds: ['one', 'two'] }]);
  assert.deepEqual(graph.links.map((l) => [l.source, l.target].sort()), [['one', 'two']]);
});

test('constellation layout keeps stars apart and handles an empty list', () => {
  const areas = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id, spectral: 'G' as const, summary: '', questions: [], methods: [] }));
  const publications = Array.from({ length: 40 }, (_, i) => ({
    id: `paper-${i}`, title: 'Paper', authors: [], year: null, venue: '', type: 'journal' as const, areaIds: [areas[i % 4]!.id], projectIds: [],
  }));
  const c = constellationLayout(publications, areas);
  assert.equal(c.stars.length, publications.length);
  for (let i = 0; i < c.stars.length; i++) for (let j = i + 1; j < c.stars.length; j++)
    assert.ok(Math.hypot(c.stars[i]!.x - c.stars[j]!.x, c.stars[i]!.y - c.stars[j]!.y) > 30);
  assert.deepEqual(constellationLayout([], areas).stars, []);
});

test('orbit layout places later milestones further along their track', () => {
  const o = orbitLayout([
    { id: 'a', date: '2020', track: 'research' }, { id: 'b', date: '2023', track: 'research' }, { id: 'c', date: null, track: 'research' },
  ]);
  const at = (id: string) => o.points.find((p) => p.id === id)!.progress;
  assert.ok(at('a') < at('b') && at('b') < at('c'));
});

test('reference architecture tensor shapes are consistent', () => {
  const s = modelShapes({ size: 128, channels: 3, stages: [32, 64, 128], heads: 8, blocks: 4 });
  assert.equal(s.find((l) => l.id === 'cnn-3')!.shape, '128 × 16 × 16');
  assert.equal(s.find((l) => l.id === 'tokens')!.shape, '256 × 128');
  assert.equal(s.find((l) => l.id === 'anomaly')!.shape, '1 × 16 × 16');
  assert.throws(() => modelShapes({ size: 100, channels: 3, stages: [32, 64, 128], heads: 8, blocks: 4 }), /divisible/);
  assert.throws(() => modelShapes({ size: 128, channels: 3, stages: [32, 64, 100], heads: 8, blocks: 4 }), /heads/);
});
