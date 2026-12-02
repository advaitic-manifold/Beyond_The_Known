# Content guide

All content lives in `src/data/`. The field definitions are in `types.ts`.

| File | Holds |
|---|---|
| `profile.ts` | Name, role, introduction, about text, questions, principles, email, links, CV file |
| `research.ts` | Research areas (galaxies) |
| `projects.ts` | Projects and their components (planetary systems) |
| `publications.ts` | Publications (stars) |
| `skills.ts` | Skill clusters |
| `experience.ts` | Appointments, education, milestones |
| `sentinel.ts` | The written explanation of each Cosmic Sentinel stage |
| `settings.ts` | Template visibility and the sky seed |

## When something changes

1. Edit the matching file in `src/data/`.
2. For a paper decision, update its `status`, `type`, `venue` and `year` in
   `publications.ts`. Use `type: 'manuscript'` until it is accepted or selected.
3. Update the same wording in `profile.ts` (summary and activities), `experience.ts`
   (milestones) and the project description.
4. Replace `public/Manav_Patel_CV.pdf` with your latest CV.
5. Run `npm test`.

An entry with `template: true` is labelled **Template** on the site, which is useful for a
slot you have not finished. Set `showTemplates: false` in `settings.ts` to hide such slots.

## Connecting entries

Entries refer to each other by `id` (lower-case letters, digits and hyphens):

- `projects[].areaIds` and `skillIds`
- `publications[].areaIds` and `projectIds`
- `experience[].areaIds`

If you delete or rename an entry, remove the references to it. Otherwise `npm test` fails,
names the broken reference, and the deployment stops. For example, removing the
`cosmic-sentinel` project means removing it from its publication.

Practical limits:

- Mark at most one project with `flagship: true`.
- A project's `status` is optional. Leave it out if you would rather not state one.
- Up to seven components per project keep the orbit labels apart.
- `spectral` on a research area picks its colour: `B`, `F`, `G` or `M`.

## Publications from BibTeX

```bash
npx tsx scripts/import-bibtex.ts refs.bib
```

This **replaces** `src/data/publications.ts`. Then:

- Fill in `areaIds` and `projectIds`. Until then, imported stars gather around the first
  research area.
- Check for LaTeX accent commands such as `\"o`; type the character (`ö`) instead.
- Check venues that relied on `@string` abbreviations; the importer does not expand them.
- Make sure citation keys are unique.

## CV and contact

- The CV page is generated from the same records, and visitors can print it. **Download PDF**
  serves your own file.
- The file is `public/Manav_Patel_CV.pdf`, named in `cvPdf` in `profile.ts`.
- The contact form stays disabled until `email` is set. A static site has no mail server,
  so the form opens the visitor's email app. The address is part of the published site.

## Claims and results

Results and paper statuses are taken from your CV. There are no skill ratings. The
Cosmic Sentinel demonstration computes real values on synthetic images with fixed,
hand-designed filters and untrained attention. If you connect a trained model or real data,
update the explanations in `sentinel.ts`, `Instruments.tsx` and `SentinelLab.tsx` so they
still describe what is shown.

## Changing the sky

`skySeed` in `settings.ts` changes every procedural element of the sky. Colours and type are
in `src/styles/tokens.css`; the 3D scene has its own colours in `src/engine/`.
