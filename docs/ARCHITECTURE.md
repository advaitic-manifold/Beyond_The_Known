# Architecture

## Shape of the system

Astro renders every page to static HTML. React components in `components/sections/` produce
the written content at build time and ship no JavaScript. Components in
`components/islands/` are hydrated in the browser for interaction.

```
src/data ──► sections (static HTML) ──► readable page
    │
    └─────► islands ──► store ──► CosmosBackground ──► engine/cosmos (Three.js)
                │                        └──────────► gpu/dust (WebGPU or WebGL2)
                ├──► engine/viewers (3D instrument views)
                └──► lib/compute ──► Web Worker ──► lib/sentinel, lib/latent
```

| Layer | Responsibility | Depends on |
|---|---|---|
| `lib/` | Science and logic: FITS, pipeline, PCA, layouts, quality, camera journey | Nothing visual |
| `data/` | Content and cross references | Types only |
| `engine/`, `gpu/` | Drawing | `lib/`, `data/` |
| `components/` | HTML and interaction | Everything above |

Islands share state through a small store (`lib/store.ts`): quality tier, motion, current
station, scene status and observatory selection.

## Travel through space

Each home page section carries a `data-station` attribute. `lib/journey.ts` converts scroll
position into a fractional station number, and a Catmull-Rom spline through the station
camera poses gives the camera position. The camera rests while a section is being read and
moves between sections.

## Decision: WebGL2 scene with a WebGPU compute effect

**Status:** accepted.

**Context.** The brief asks for WebGPU when available with automatic WebGL fallback, plus
custom shaders, on a static site that has to work on phones.

| Option | For | Against |
|---|---|---|
| A. `WebGLRenderer` with GLSL shaders; separate WebGPU compute for dust, WebGL2 transform feedback as fallback | One shader set for the scene; stable, widely used API; the GPU work that gains most from compute uses it | The main scene never uses WebGPU; two small simulation implementations |
| B. Three.js `WebGPURenderer` with TSL node materials | One renderer with built-in fallback; WebGPU for the whole scene | Fast-moving API that changed again in r187; could not be tested where this was written |

**Decision.** A.

**Consequences.** The HUD reports "WebGL2" or "WebGL2 with WebGPU dust". Moving the scene to
WebGPU later means rewriting `engine/shaders` and `engine/materials.ts` in TSL; `lib/`,
`data/` and the islands are unaffected. Revisit when that API settles.

## Performance

| Tier | Stars | Galaxy particles | Dust grains | Max pixel ratio | Lensing |
|---|---:|---:|---:|---:|---|
| Low | 3,500 | 5,000 | 1,500 | 1 | off |
| Medium | 7,000 | 12,000 | 5,000 | 1.25 | on |
| High | 14,000 | 28,000 | 14,000 | 1.5 | on |
| Ultra | 24,000 | 48,000 | 40,000 | 2 | on |

- The starting tier comes from device capabilities (`lib/quality.ts`). Software renderers
  and data-saver mode start at Low; no WebGL2 means 3D off.
- With quality on Automatic, sustained slow frames step the tier **down**. It never steps up
  by itself, which avoids oscillation.
- Three.js is loaded on demand, after the page is interactive.
- Instrument 3D views are created near the screen and released when far away.
- The dust loop skips frames when the GPU already has two in flight.
- Heavy computation runs in a Web Worker, with a main-thread fallback.
- Animation pauses in hidden tabs and respects the reduced-motion setting.

## Fallbacks

| Failure | Result |
|---|---|
| No JavaScript | All written content; drawn sky |
| No WebGL2, or 3D turned off | Drawn sky; flat SVG or canvas instruments |
| Three.js fails to load or start | Same, page stays usable |
| WebGL context lost (sky) | Canvas removed, drawn sky returns |
| No WebGPU, or device lost | Dust runs on WebGL2 |
| Web Worker unavailable | Computation on the main thread |

## Constraints to keep

- **Round server-rendered coordinates** (`round2`). Trigonometry can differ in the last bit
  between the build machine and the browser, which breaks hydration. A test checks this.
- **Hydrate panels with `client:idle`**, not `client:visible`. Panels that grow while
  scrolling past make section links land in the wrong place. A test checks this.
- **Build internal links with `href()`** from `lib/url.ts`, so project-site base paths work.

## FITS viewer limits

Two-dimensional images from the primary unit or first image extension; integer and floating
point types (BITPIX 8, 16, 32, -32, -64); TAN and linear world coordinates; at most 36
megapixels and 200 MB. Tile-compressed images and tables are reported as unsupported. Files
are read in the browser and are not uploaded.
