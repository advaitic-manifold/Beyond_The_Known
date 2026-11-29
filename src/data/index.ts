import { profile } from './profile';
import { areas } from './research';
import { projects } from './projects';
import { publications } from './publications';
import { clusters } from './skills';
import { experience, education, milestones } from './experience';
import type { Templated } from './types';
import { settings } from './settings';

export * from './types';
export { settings };

/** Everything, unfiltered. Used by validation tests and scripts. */
export const content = { profile, areas, projects, publications, clusters, experience, education, milestones };

export const visible = <T extends Templated>(list: readonly T[], showTemplates = settings.showTemplates): T[] =>
  showTemplates ? [...list] : list.filter((item) => !item.template);

// Cross references are filtered too, so hiding templates cannot leave dangling ids.
const shownProjects = visible(projects).concat(
  settings.showTemplates ? [] : projects.filter((p) => p.flagship && p.template),
);

/** What pages render. */
export const site = {
  profile,
  // Research areas are always shown because other entries refer to them.
  areas,
  projects: shownProjects,
  publications: visible(publications),
  clusters: visible(clusters),
  experience: visible(experience),
  education: visible(education),
  milestones: visible(milestones),
};

export const areaById = (id: string) => areas.find((a) => a.id === id);
