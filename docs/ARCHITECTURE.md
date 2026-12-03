# Toolbox: Architecture Notes

Planning notes for a set of engineering calculators, hosted statically at
**https://grahmification.github.io/toolbox/**. Nothing has been built yet; this records the decisions made and why.

## Goals and requirements

- Several **independent** engineering calculators in one repo, sharing a look and some core code.
- **Static hosting** on GitHub Pages, in its own repo (`Grahmification/toolbox`), separate from the main Jekyll/Chirpy site (like the `weather` project).
- **Rich UI**: diagrams, graphs, interactive SVG (dragging handles, adding/removing elements, linked views).
- **SI units only** for now, but adding other units or unit systems later should take little work.
- **Look similar** to the existing sites (the weather site's CSS is the easiest starting point).
- **Tests** are optional but welcome, especially for the math.

## Decision: Vite + TypeScript + Svelte

### Why not plain vanilla JS (like weather)?

Vanilla HTML/CSS/JS with JSDoc `@ts-check` and no build step was the first option considered. It's the simplest to maintain and works well for diagrams with a **fixed** set of elements.

It falls short once diagrams become **dynamic**. Rebuilding the SVG on every state change breaks dragging: replacing the element being dragged loses pointer capture. So you have to keep elements alive and patch their attributes. When the *number* of elements changes (adding or removing loads, supports, links), that turns into hand-written create/update/remove bookkeeping for every list of elements. Keeping the DOM in step with state like this is what UI frameworks do for you.

### What Vite + TypeScript adds

| Benefit | Notes |
|---|---|
| Real TypeScript | JSDoc `@ts-check` covers most of it. TS also allows **branded unit types**, so the compiler catches millimetres passed where metres are expected. |
| npm imports, bundled | No CDN links or SRI hashes. Unused code is dropped from the build. |
| Hot reload | Fast iteration on SVG layout without losing state. |
| Vitest | Test runner with watch mode. |
| Multi-page builds | One HTML entry point per calculator, with `base: '/toolbox/'` set once. |

**Costs:** a build step (Pages deploys the built `dist/`), `node_modules` and dependency updates, and more parts that can break over time. A project left alone for a couple of years may need dependency fixes before it builds again, though the deployed static output keeps working.

### Why Svelte

SVG in a Svelte template is just markup, and it updates automatically. Keyed `{#each}` blocks handle adding and removing elements, and Svelte actions (`use:draggable`) package up drag behaviour for reuse. This removes the hand-written state store, render loop and element bookkeeping a vanilla version would need. The compiled output is small with no large runtime, and TS support is good.

```svelte
<svg viewBox="0 0 1000 300">
  <line x1={0} y1={150} x2={L * scale} y2={150} class="beam" />
  {#each loads as load (load.id)}
    <circle cx={load.x * scale} cy={150} r="8" use:draggable={(x) => (load.x = x / scale)} />
  {/each}
  <path d={momentPath(result)} class="moment" />
</svg>
```

## Alternatives considered

| Option | Good fit when | Verdict |
|---|---|---|
| Vanilla JS + JSDoc | Mostly fixed diagrams, want zero maintenance | Simplest, but won't scale to dynamic diagrams. |
| Vite + TS, no framework | Want TS/npm but UI is simple | Doesn't solve the element-list problem. |
| **Vite + TS + Svelte** | Interactive SVG with dynamic elements | **Chosen.** |
| Vite + TS + Solid / Preact | Same as Svelte, if you prefer JSX | Equally valid. A matter of taste. |
| Vite + TS + React | Already know React, or want its ecosystem | Works, but heavier than needed. |
| Astro (with Svelte inside) | Lots of written content: derivations, references, notes | Worth revisiting if the docs side grows. |
| SvelteKit / Next (static export) | Single-page app with client-side routing | Not needed. The calculators are independent pages. |
| One repo per calculator | — | Rejected: duplicated styling, more deploys, no shared landing page. |
| Schema-driven generic page | Simple formula-in/formula-out calculators | Rejected as the main approach because it gets awkward with custom diagrams. A schema-built form *component* may still be handy for simple inputs. |

### How to choose (for future reference)

1. **Will users add/remove things in diagrams, or have linked views?** If yes, use a framework. If no, vanilla is fine.
2. **Who reads and edits the code?** Prefer what you know or want to learn.
3. **How much maintenance can you tolerate?** For none at all, use vanilla. If an occasional `npm update` is fine, a build step is OK.
4. **Is there a lot of written content alongside the tools?** If so, consider Astro.

## Proposed structure

```
toolbox/
  .github/workflows/pages.yml     # npm ci → test → build → deploy dist/
  docs/                           # project notes (this file); not part of the build
  package.json
  vite.config.ts                  # root: 'src', base: '/toolbox/', finds src/*.html automatically
  tsconfig.json
  src/                            # Vite root: the top of the site (see "Decision: entry pages live in src/")
    index.html                    # landing page → /toolbox/
    <name>.html                   # one thin entry page per calculator → /toolbox/<name>
    home/
      Home.svelte                 # landing page with a card per calculator
      main.ts                     # mounts Home
    styles/
      base.css                    # theme variables (light/dark), element defaults (adapted from weather)
      components.css              # buttons, inputs, result panels
    lib/
      units.ts                    # quantities, display units, conversions (SI internally)
      format.ts                   # significant figures, engineering notation
      url.ts                      # save state to the query string for shareable links
      actions/draggable.ts        # pointer capture, screen-to-SVG conversion, limits/snapping
      components/
        Header.svelte             # links back to grahmification.github.io and the toolbox home
        NumberInput.svelte        # number input tied to a quantity and display unit
        Plot.svelte, Axis.svelte  # simple SVG plots matching the diagrams
    calcs/
      <name>/
        calc.ts                   # pure math: inputs in, results out, no UI code
        calc.test.ts              # Vitest against reference values (optional)
        App.svelte                # the calculator UI
        main.ts                   # mounts App; loaded by src/<name>.html
```

Entry pages stay thin: just the HTML shell and a `<script type="module" src="./calcs/<name>/main.ts">`. All real code lives under `src/calcs/<name>/`, so moving the entry pages later (see below) only touches the HTML files and `vite.config.ts`.

## Decision: entry pages live in `src/`

Vite normally treats the repo root as the web root: `index.html` sits in the repo root and a page's URL follows its path from there. Instead, `vite.config.ts` sets `root: 'src'`, and each page is a top-level HTML file in `src/`.

| Source file | URL |
|---|---|
| `src/index.html` | `/toolbox/` |
| `src/beam.html` | `/toolbox/beam` (also `/toolbox/beam.html`) |

`src` never appears in a URL. GitHub Pages, `vite dev` and `vite preview` all serve `beam.html` at the extensionless `/toolbox/beam`.

**Why:**

- **Tidier repo root.** The root holds only tooling config (package, Vite, TypeScript, ESLint, Prettier, Git) plus `README`, `LICENSE`, `docs/` and `src/`. Pages don't add files or folders there.
- **Short, shareable URLs.** `/toolbox/beam` rather than `/toolbox/calcs/beam/`. This matters because calculator state is shared through URLs (principle 7 below). Settle URLs before links are published, since changing them later breaks bookmarks.

**Costs and gotchas:**

- **Non-default config.** Vite docs, tutorials and `create-vite` templates assume `index.html` in the repo root. The comment at the top of `vite.config.ts` points here.
- **`build.outDir` is `'../dist'` with `emptyOutDir: true`.** Without `emptyOutDir`, Vite won't clear an output folder outside its root and stale files pile up in `dist/`.
- **Vitest uses the Vite root too.** Test `include` patterns are relative to `src/` (`'**/*.test.ts'`). A pattern like `'src/**/*.test.ts'` silently matches nothing, and `--passWithNoTests` hides that. If a new test doesn't appear in the `npm test` output, check this first.
- **`cacheDir` is set to `'../node_modules/.vite'`.** Vite and Vitest otherwise create their cache in `src/node_modules/.vite/`.
- **A `svelte.config.js` would also be looked for in `src/`.** The Svelte Vite plugin searches the Vite root. There isn't one now. Svelte strips TypeScript types in `.svelte` files without a preprocessor, and `erasableSyntaxOnly` in `tsconfig.json` makes `npm run check` reject the TS features that would need one (`enum`, `namespace`, constructor parameter properties). If one is added in the repo root (e.g. for SCSS via `vitePreprocess()`), point the plugin at it with `svelte({ configFile: '../svelte.config.js' })`.
- **`public/` and `.env` files would be read from `src/`**, not the repo root. Neither exists yet. If they're added, put them in `src/` or set `publicDir: '../public'` / `envDir: '..'`.
- **Entry pages are separated from their code.** `src/beam.html` loads `src/calcs/beam/main.ts`, so a calculator lives in two places (one thin HTML file plus its folder). The alternative `src/calcs/<name>/index.html` keeps everything in one folder but gives `/toolbox/calcs/<name>/` URLs.
- **Page names share the site's top level** with Vite's `assets/` output folder and any future pages (e.g. `about.html`). Don't name a calculator `assets`.
- The dev server can serve any file under `src/` (e.g. `/toolbox/lib/units.ts`). This is harmless: it's local only, and only the HTML entries and what they import end up in `dist/`.

**Alternatives considered:**

| Layout | URL | Why not |
|---|---|---|
| Vite defaults: `index.html` + `calcs/<name>/index.html` in the repo root | `/toolbox/calcs/<name>/` | Longer URLs, and adds `index.html` + `calcs/` to the root. Otherwise a perfectly good choice. |
| `<name>.html` in the repo root | `/toolbox/<name>` | One root file per calculator. |
| `root: 'pages'` with `pages/<name>.html` | `/toolbox/<name>` | Same config cost as `src/`, plus every page loads scripts from outside the root (`../src/...`). |
| Everything (config included) in an `app/` subfolder | unchanged | Every npm command and CI step needs `cd app`. Git/GitHub files and `README` must stay in the root anyway. |

**To reverse (back to Vite defaults):**

1. `git mv src/index.html index.html` and change its script to `src="/src/home/main.ts"`.
2. For each calculator, move `src/<name>.html` to `calcs/<name>/index.html` and change its script to `src="/src/calcs/<name>/main.ts"`.
3. In `vite.config.ts`: remove `root`, `cacheDir`, `outDir` and `emptyOutDir`. Change the entry glob back to `index.html` + `calcs/*/index.html` (resolved from the repo root), and change the test `include` back to `'src/**/*.test.ts'`.
4. Update links to calculators (landing-page cards, the main site) from `/toolbox/<name>` to `/toolbox/calcs/<name>/`. Previously shared links will break unless a redirect page is left at each old path.
5. Run `npm run build` and check the layout of `dist/`, then run `npm test` and confirm the tests are actually found.

Calculator code (`calc.ts`, `App.svelte`, tests) is unaffected either way.

## Design principles

1. **Keep the math separate from the UI.** Each `calc.ts` is a set of pure functions with no DOM or Svelte code. This keeps the math testable and makes any future change of framework cheap, since only the UI layer would change.
2. **One state per calculator, one-way flow.** Typed inputs, drags and the URL all update the same state. Results are computed from it (`$derived`) and the SVG and plots render from the results. Inputs and diagram can't get out of sync.
3. **Calculators are independent.** They share `src/lib` but never import from each other. Adding one means adding a `src/calcs/<name>/` folder, a `src/<name>.html` entry page and a landing-page card (the build finds entry pages automatically).
4. **Units at the boundary only.** Store and compute everything in base SI. The UI works with *quantities*, and conversion happens only when values are displayed or entered:
   ```ts
   length: { base: 'm',  units: { m: 1, mm: 1e-3 } }
   stress: { base: 'Pa', units: { Pa: 1, MPa: 1e6, GPa: 1e9 } }
   ```
   Adding imperial later means adding table entries and a unit-system setting, with no changes to calculator math. Branded TS types (for example `type Metres = number & { __unit: 'm' }`) can optionally guard against mix-ups.
5. **Diagrams in plain SVG.** Use Svelte templates and the shared `draggable` action. Skip D3's DOM handling; small packages like `d3-scale` are fine if useful.
6. **Plots in SVG too.** A shared `Plot.svelte` keeps plots looking like the diagrams and lets them have draggable points and share state with the diagram. Use a charting library (Chart.js, uPlot) only where a calculator needs zooming, tooltips or many series.
7. **Shareable state.** Save inputs to the URL (e.g. `/toolbox/beam?L=2&E=200e9`) so calculations can be bookmarked and linked.

## Deployment and development

- **Hosting:** GitHub Pages project site at `/toolbox/`. In repo Settings > Pages, set Source to "GitHub Actions".
- **Workflow:** on push to `main`, run `npm ci`, run tests, run `vite build`, then upload `dist/`.
- **Paths:** set `base: '/toolbox/'` in Vite. Never hard-code root-absolute paths like `/css/...`, because they'd point at the main site. In entry pages, reference scripts relative to the page (`./calcs/<name>/main.ts`).
- **Vite root:** `src/`, not the repo root. Build output still goes to `dist/` in the repo root. See "Decision: entry pages live in `src/`".
- **Local development:** `npm run dev` (hot reload). `npm run build && npm run preview` checks the production build.
- **Main site:** add a tab or link in the Chirpy site pointing to `/toolbox/`.
- **Styling:** copy and adapt the weather site's `base.css` and `components.css` instead of linking across sites, so a change to one site can't break the other.

## Note: porting from vanilla later

If the project had started as vanilla JS, porting to Svelte would go roughly like this:

| Layer | Effort |
|---|---|
| Math, units, formatting, URL state | Trivial: rename to `.ts` and add types. Tests carry over. |
| CSS, HTML pages | Easy. |
| Vanilla UI core (state store, input binding, SVG bookkeeping) | Thrown away. Svelte replaces it. |
| Per-calculator view code | Rewritten. Usually the biggest part of an interactive calculator. |

Because the calculators are independent pages, a port can be gradual: move to Vite first (vanilla modules run as-is), then convert one calculator at a time. Since Svelte is the expected end state, it's cheaper to start with it and avoid writing each view twice.

## Possible later additions

- Print stylesheet for clean printouts of results.
- Export diagrams and plots as SVG/PNG.
- Equation display (KaTeX) showing the formulas used.
- Imperial units via the unit-system setting.

## First step

Scaffold the project with the landing page, shared `lib` and one real calculator that uses inputs, a draggable diagram and a plot. A good candidate is a simply supported beam with draggable point loads and live shear/moment diagrams. If the shared code holds up for that, the following calculators are mostly new `calc.ts` + `App.svelte` files.
