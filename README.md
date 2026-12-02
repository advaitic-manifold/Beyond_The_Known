# Research universe

A static research portfolio explored as a scientific cosmos, built with Astro, React,
Three.js and WebGL2, with a WebGPU compute effect where the browser supports it.

| In the universe | On the site |
|---|---|
| Galaxies | Research areas |
| Planetary systems | Projects and their components |
| Stars and constellations | Publications |
| Neural constellations | A reference model architecture |
| Linked clusters | Skills |
| Orbital paths | Appointments and milestones |

It includes the Cosmic Sentinel pipeline demonstration, a FITS image viewer, a 3D
architecture view, a latent-space point cloud, a publication explorer, a command palette
(Ctrl/Cmd + K), an observatory mode and a scientific HUD. Written content is plain HTML and
stays readable without 3D or JavaScript. Instruments that compute results need JavaScript.

## Before you rely on it

This project has **not yet been built with Astro or run with the real Three.js library**.
It was written in an environment without package downloads. The first GitHub Actions run is
the first real build, and nobody has seen the finished 3D sky. See
[docs/TESTING.md](docs/TESTING.md) for what was checked and what to check after deploying.

The content in `src/data/` comes from Manav Patel's CV. Search engines are allowed to index
the site, and it publishes the email address and education details from that CV.

## Publish on GitHub Pages

1. Create a repository on GitHub. Use `your-name.github.io` for a site at the root of that
   address, or any other name for `your-name.github.io/repository-name/`. On a free GitHub
   account the repository must be public.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
   Do this before the first push, or the first run will fail.
3. Unzip the project, open a terminal in its folder and push it:

   ```bash
   git init -b main
   git add .
   git commit -m "Research universe"
   git remote add origin https://github.com/YOUR-NAME/YOUR-REPOSITORY.git
   git push -u origin main
   ```

4. Open the **Actions** tab. When "Deploy to GitHub Pages" finishes, the site address
   appears on the `deploy` job.

The workflow sets the address and base path itself, so you do not edit any configuration.

**Uploading through the website instead:** the hidden `.github` folder is what deploys the
site, and file managers often leave hidden files out. Show hidden files before dragging
(macOS: Cmd + Shift + period), keep the folder structure, and confirm that
`.github/workflows/deploy.yml` appears in the repository. If it does not, create it with
**Add file → Create new file**, type that path and paste the contents. GitHub accepts at
most 100 files per web upload and this project has more, so upload it in batches. The
branch must be called `main`.

## Run it on your computer

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev            # local server with live reload
npm test               # tests; the deployment runs these too
npm run check          # Astro and TypeScript type checks
npm run build          # static site in dist/
npm run preview        # serve the built site
npm run placeholders   # list entries still marked as templates
```

After the first `npm install`, commit `package-lock.json`. The workflow then installs
exactly those versions with `npm ci`.

## Make it yours

Everything you are likely to edit is in `src/data/`. Start with `profile.ts`, then follow
[docs/CONTENT.md](docs/CONTENT.md).

## Controls

| Action | How |
|---|---|
| Search sections, projects, publications and actions | Ctrl + K or Cmd + K |
| Change quality or animation, or turn 3D off | **Display** in the header |
| Explore the sky | **Observatory** in the header (needs the 3D sky running) |
| In observatory mode | Drag or arrows to orbit, scroll or + and − to zoom, `[` and `]` to change station, Escape to leave |

## Browser support

The 3D sky and 3D instrument views need WebGL2. WebGPU is optional and only drives the
cosmic dust; without it the same effect runs on WebGL2. Without WebGL2 the site shows a
drawn sky and flat versions of the instruments.

## Documentation

- [Content guide](docs/CONTENT.md): editing, publications, CV, contact
- [Architecture](docs/ARCHITECTURE.md): structure, rendering decision, performance
- [Accessibility](docs/ACCESSIBILITY.md): what is supported and what is untested
- [Testing](docs/TESTING.md): automated tests and verification status
- [Deploy checklist](docs/DEPLOY.md): before and after publishing, and troubleshooting

## Layout

```
src/
  data/         your content (edit this)
  pages/        routes: home, CV, publications, projects, Cosmic Sentinel, 404
  layouts/      the page shell
  components/   sections/ (static HTML), islands/ (interactive), ui/
  engine/       Three.js scene, shaders and instrument viewers
  gpu/dust/     WebGPU compute and WebGL2 dust simulation
  lib/          science and application logic without UI
  styles/       design tokens and CSS
tests/          Node test runner
scripts/        BibTeX import, placeholder report
```
