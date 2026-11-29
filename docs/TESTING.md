# Testing

## Automated tests

```bash
npm test         # Node's test runner; also runs in the deployment workflow
npm run check    # Astro and TypeScript checks; not part of the build
```

| Area | Examples |
|---|---|
| Application logic | Quality tiers, camera journey, search, URLs under a base path |
| Science code | FITS reading and coordinates, display stretches, PCA, pipeline stages, source injection |
| Content | Unique identifiers, valid cross references, no skill percentages, empty template publications |
| Layout | Spacing, stable rounded coordinates, orbit labels |
| Importer | BibTeX parsing |
| Regressions | GPU frame gate, panel hydration mode |

Tests cannot tell whether your statements are true, and type errors do not stop
`npm run build`.

## Verification status of this delivery

### Checked

- The automated tests above.
- TypeScript checks, using hand-written stand-ins for the packages that were not installed.
- Browser runs in headless Chromium against a **stand-in build**: the real React components
  and styles bundled with esbuild into pages that mirror the `.astro` files. Covered layout
  at several widths, hydration, interactive features and fallbacks.
- The nine GLSL shaders compile and link in WebGL2 with a prefix imitating Three.js.
- The dust simulation draws and moves on both WebGPU and WebGL2, on a software GPU.
- The pipeline demonstration found its injected sources for seeds 1 to 100. This is a test
  of the demonstration on its own synthetic data, not a measure of scientific performance.

The stand-in build tooling is not part of this repository.

### Not checked

- `astro build`, `astro dev` and `astro check`
- Any code that runs against the real Three.js library: the sky, camera travel, lensing,
  observatory picking and the three 3D instrument views
- The appearance of the 3D visuals
- Frame rates on real graphics hardware, phones or tablets
- Firefox, Safari and screen readers
- The GitHub Actions workflow and the deployed site

Treat the first workflow run and the first look at the deployed site as part of testing.
Follow [DEPLOY.md](DEPLOY.md).
