import { test } from 'node:test';
import assert from 'node:assert/strict';
import { skillGraph, constellationLayout, orbitLayout, orreryLayout } from '../src/lib/layout';
import { content } from '../src/data';

// These coordinates are rendered on the build machine and again in the visitor's browser.
// Trigonometry may differ in the last bit between JavaScript engines, which breaks hydration.
const stable = (value: unknown, path = 'layout'): void => {
  if (typeof value === 'number') assert.equal(value, Math.round(value * 100) / 100, `${path} = ${value} has more than 2 decimals`);
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) if (!['progress', 'weight'].includes(k)) stable(v, `${path}.${k}`);
};

test('server-rendered SVG coordinates are rounded so hydration matches across engines', () => {
  stable(skillGraph(content.clusters, content.projects));
  stable(constellationLayout(content.publications, content.areas));
  stable(orbitLayout([...content.milestones]));
  stable(orreryLayout(7));
});

test('orrery labels never overlap and stay on the plate, at desktop and phone text sizes', () => {
  // Approximate text box: 0.55em per character; phones use a 19px label inside the 600-unit plate.
  for (const size of [14, 19]) for (let count = 1; count <= 7; count++) {
    const boxes = orreryLayout(count).map((p) => {
      const half = (22 * size * 0.55) / 2;
      return { left: p.x - half, right: p.x + half, top: p.labelY - size, bottom: p.labelY + 3 };
    });
    assert.equal(boxes.length, count);
    for (const [i, a] of boxes.entries()) {
      assert.ok(a.left >= 0 && a.right <= 600 && a.top >= 0 && a.bottom <= 440, `label ${i} of ${count} at ${size}px leaves the plate`);
      for (const [j, b] of boxes.entries()) if (j > i) assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top, `labels ${i} and ${j} of ${count} overlap at ${size}px`);
    }
  }
});

test('each planet sits on its own orbit', () => {
  for (const p of orreryLayout(7)) assert.ok(Math.abs(((p.x - 300) / p.rx) ** 2 + ((p.y - 220) / p.ry) ** 2 - 1) < 0.01);
});

test('skill and cluster labels never overlap with six clusters, at desktop and phone text sizes', () => {
  const clusters = [6, 6, 5, 5, 4, 5].map((n, c) => ({
    id: `c${c}`, name: 'Cluster title x', summary: '',
    skills: Array.from({ length: n }, (_, k) => ({ id: `s${c}-${k}`, name: 'Fifteen chars x', note: '' })),
  }));
  const g = skillGraph(clusters, []);
  for (const [size, title] of [[13.5, 18], [18, 18]] as const) {
    const box = (x: number, y: number, h: number) => ({ left: x - (15 * h * 0.52) / 2, right: x + (15 * h * 0.52) / 2, top: y - h * 0.8, bottom: y + h * 0.2 });
    const boxes = [...g.nodes.map((n) => box(n.x, n.y - 12, size)), ...g.clusters.map((c) => box(c.x, c.labelY, title))];
    for (const [i, a] of boxes.entries()) {
      assert.ok(a.left >= 0 && a.right <= g.width && a.top >= 0 && a.bottom <= g.height, `label ${i} leaves the plate at ${size}px`);
      for (const [j, b] of boxes.entries()) if (j > i) assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top, `labels ${i} and ${j} overlap at ${size}px`);
    }
  }
});
