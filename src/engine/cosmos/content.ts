import { site } from '../../data';
import { constellationLayout, skillGraph } from '../../lib/layout';
import { modelShapes, SENTINEL_CONFIG } from '../../lib/architecture';

export const SPECTRAL_HEX = { B: '#93b4ff', F: '#e9e6dc', G: '#e6bd78', M: '#e08a72' } as const;

/** The data the 3D scene draws. Derived from the same files as the written pages. */
export function cosmosContent() {
  return {
    areas: site.areas.map((a) => ({ id: a.id, name: a.name, color: SPECTRAL_HEX[a.spectral], summary: a.summary })),
    projects: site.projects.map((p) => ({ id: p.id, title: p.title, summary: p.summary, flagship: !!p.flagship, components: p.components, areaId: p.areaIds[0] ?? '' })),
    publications: site.publications.map((p) => ({ id: p.id, title: p.title })),
    constellation: constellationLayout(site.publications, site.areas),
    skills: skillGraph(site.clusters, site.projects),
    layers: modelShapes(SENTINEL_CONFIG),
    experience: site.experience.map((e) => ({ id: e.id, title: e.role, summary: e.organisation })),
    milestones: site.milestones.map((m) => ({ id: m.id, title: m.title, summary: m.summary, track: m.track })),
  };
}
export type CosmosContent = ReturnType<typeof cosmosContent>;

export interface PickInfo { id: string; station: string; title: string; text: string; path?: string }
