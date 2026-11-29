/** Lists every entry still marked `template: true`. */
import { content, settings } from '../src/data';

const groups: [string, { template?: boolean }[], (item: any) => string][] = [
  ['profile.ts', [content.profile], (p) => p.name],
  ['research.ts', content.areas, (a) => a.id],
  ['projects.ts', content.projects, (p) => p.id],
  ['publications.ts', content.publications, (p) => p.id],
  ['skills.ts', content.clusters, (c) => c.id],
  ['experience.ts', [...content.experience, ...content.education, ...content.milestones], (e) => e.id],
];
let total = 0;
for (const [file, list, label] of groups) {
  const pending = list.filter((i) => i.template);
  total += pending.length;
  if (pending.length) console.log(`src/data/${file}: ${pending.map(label).join(', ')}`);
}
if (!content.profile.email) console.log('src/data/profile.ts: email is empty, so the contact form is disabled.');
console.log(total ? `\n${total} template entries. They are ${settings.showTemplates ? 'shown with a "Template" label' : 'hidden'} (src/data/settings.ts).` : 'No template entries remain.');
