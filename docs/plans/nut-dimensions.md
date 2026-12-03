# Plan: Nut dimensions visualizer

The second dimension page, a sibling of the screw page: pick a nut type and thread size and see a dimensioned drawing plus a table of the same values with tolerances.

URL: `/toolbox/nuts` (e.g. `/toolbox/nuts?type=din934&size=M6`).

## Scope

| Topic | Decision |
|---|---|
| Nut types | Hexagon nut **DIN 934** (`din934`), thin (jam) nut, chamfered **DIN 439 B** (`din439b`), nylon-insert lock nut **DIN 985** (`din985`). Each shows its ISO replacement as related info: ISO 4032, ISO 4035 and ISO 10511. The ISO versions have smaller widths across flats at M10 (16 instead of 17) and M12 (18 instead of 19), so the page says that. |
| Sizes | Metric coarse thread, the same range as the screws: DIN 934 and DIN 439 B M1.6 to M12, DIN 985 M3 to M12 (no smaller sizes in the sources). Fine pitches are listed in the thread row, as on the screw page. |
| Selection | Type and size only (no length). A size the type doesn't have becomes the nearest one it does. |
| Tolerances | Min/max wherever the sources give them, in the same format as the screws (`10 0/−0.22`, `min 3`). Internal thread class `6H`, shown as a label only. |
| Units | Millimetres, as for the screws. |

## Data

From public supplier tables, at least two sources per standard, with disagreements resolved by majority and noted in the file's comment. Sources are described generically.

```ts
type NutType = 'din934' | 'din439b' | 'din985';

interface NutSize {
  size: string;   // 'M6'
  d: number;      // nominal thread diameter
  pitch: number;  // coarse
  s: Dim;         // width across flats
  e: Dim;         // width across corners (min)
  m: Dim;         // height. DIN 985: height of the metal hex part
  h?: Dim;        // DIN 985: total height, including the nylon insert
  mw: Dim;        // minimum wrenching height (tables label it m' or mw)
  dw: Dim;        // bearing face diameter
  da: Dim;        // diameter of the countersink at the thread
}
```

Research found two or more agreeing DIN sources for every value, with these notes for the data file comments:

- `dw` differs between standards that share a width across flats: DIN 934 gives 4.5, 5.8, 6.8, 8.8, 11.3, 15.3 and 17.2 (M3 to M12), while DIN 439 B and DIN 985 give 4.6, 5.9, 6.9, 8.9, 11.6, 15.6 and 17.4. Each standard keeps its own values, and the ISO 4032 values some DIN 934 pages show are excluded.
- DIN 934 `da` max at M6 and M12: one source gives 6.78 and 13.1, another 6.75 and 13. The plan uses 6.75 and 13, which also match DIN 439 B and DIN 985.
- DIN 985 has two height columns. Most sources call `m` the height of the nut part (the metal hex) and `m'` the wrenching height. One source calls `m` the wrenching height, and that one is outvoted.

## Shared code

The screw plan said shared pieces would move to `src/lib/` once a second page needed them. They move now, unchanged except for imports, and the screw page keeps working the same way:

- `src/lib/dims/dim.ts`: `Dim` (done in step 1, along with `columns()` in `src/lib/dims/columns.ts`), then `drawValue`, `tolerance`, `formatTol`, `tolParts` (from `screws/calc.ts`).
- `src/lib/dims/threads.ts`: fine pitches and the minor-diameter formula.
- `src/lib/dims/nearest.ts`: picks the nearest size (from `screws/selection.ts`).
- `src/lib/drawing/Dimension.svelte`, `src/lib/drawing/dimensionStyle.ts`.
- `src/lib/components/DimensionTable.svelte`: takes a list of rows instead of building them, so each page supplies its own `table.ts`. The `Row` type moves with it.

## Files

```
src/nuts.html
src/calcs/nuts/
  data/types.ts, din934.ts, din439b.ts, din985.ts, index.ts, data.test.ts
  selection.ts (+ test)       # type/size, nearest valid size
  table.ts (+ test)           # table rows and tooltips
  App.svelte, main.ts
  drawing/
    geometry.ts (+ test)      # hexagon, chamfer, thread and insert outlines in mm
    layout.ts (+ test)        # labels, padding and a scale that fits both views
    Drawing.svelte, TopView.svelte, SideView.svelte
src/home/Home.svelte          # add a card
```

## Drawing

- **Top view** (looking along the axis): the hexagon, the bearing-face circle `dw`, the chamfer circle `da`, and the thread drawn the usual way for an internal thread: a thick circle at the minor diameter and a thin three-quarter circle at `d`. Dimensions: `s` and `e`.
- **Side view** (looking at a flat, with the axis vertical): the hex outline showing the corner-to-corner width (`e`), the 30° chamfer drawn as the usual arcs on the faces, and the thread drawn as hidden lines. For DIN 985 the nylon collar on top, with the insert shown as hidden lines. Dimensions: `m`, plus `h` for DIN 985.
- The views sit side by side, top view first, and stack on narrow screens. Hovering a dimension highlights it in both the drawing and the table, as on the screw page.
- Nuts vary less in proportion than screws, so the layout should be simpler: one scale, with no cut and no long-length handling.
- Decided in step 3: the top view looks at the bearing face. The 30° chamfer starts at 0.95 × s, or at dw min if that is larger (changed after step 5: starting at dw min, which is only a minimum, made the chamfers far too large on M4 and smaller). The countersink is drawn at 120° (the standards allow 90° to 120°). The DIN 985 collar and insert sizes aren't in the sources, so they are proportions that look right (collar 0.95 × s, with the top chamfer starting at the collar). The thread in the top view uses the internal minor diameter D1. Every nut is drawn at most 200 px across corners, and side-by-side views are padded to the same height with their middles level. `largestScale` and `Pads` moved to `src/lib/drawing/fit.ts`.

## Table rows

Thread (`M6 × 1 – 6H`, plus fine pitches), `s`, `e`, `m`, `h` (DIN 985), `mw`, `dw`, `da`. Rows the drawing doesn't show get a tooltip explaining them.

## Steps

1. **Research and data** (done). Write the data files and sanity tests: `min ≤ max`, `e > s`, `s > d`, `h > m` for DIN 985, and spot checks against the sources.
2. **Move shared code** (done) to `src/lib/` and confirm the screw tests and page still pass.
3. **Geometry and layout** (done), with tests.
4. **Views, table and app** (done), then the entry page and the home card.
5. **Check in the browser** (done): every type at M1.6/M3, M6 and M12, light and dark, narrow and wide.
