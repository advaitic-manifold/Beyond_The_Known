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

## Suggested order

1. Edit `profile.ts`, then delete its `template: true` line. This also lets search engines
   index the site.
2. Rewrite `research.ts` and `projects.ts`. Delete `template: true` from each finished entry.
3. Replace or import publications.
4. Fill skills, experience, education and milestones.
5. Run `npm run placeholders` to see what is left.
6. Set `showTemplates: false` in `settings.ts` to hide unfinished slots. Research areas and
   the Cosmic Sentinel project stay visible, still labelled, until you finish them.
7. Run `npm test`.

## Connecting entries

Entries refer to each other by `id` (lower-case letters, digits and hyphens):

- `projects[].areaIds` and `skillIds`
- `publications[].areaIds` and `projectIds`
- `experience[].areaIds`

If you delete or rename an entry, remove the references to it. Otherwise `npm test` fails,
names the broken reference, and the deployment stops. For example, removing the
`cosmic-sentinel` project means removing it from two publication slots.

Practical limits:

- Mark at most one project with `flagship: true`.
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

- The CV page is generated from the same records. Visitors can print it or save it as PDF.
- To offer your own PDF, put it in `public/` (for example `public/cv.pdf`) and set
  `cvPdf: 'cv.pdf'`.
- The contact form stays disabled until `email` is set. A static site has no mail server,
  so the form opens the visitor's email app. The address is part of the published site.

## Claims and results

The site contains no results, publications or skill ratings made up on your behalf. The
Cosmic Sentinel demonstration computes real values on synthetic images with fixed,
hand-designed filters and untrained attention. If you connect a trained model or real data,
update the explanations in `sentinel.ts`, `Instruments.tsx` and `SentinelLab.tsx` so they
still describe what is shown.

## Changing the sky

`skySeed` in `settings.ts` changes every procedural element of the sky. Colours and type are
in `src/styles/tokens.css`; the 3D scene has its own colours in `src/engine/`.
