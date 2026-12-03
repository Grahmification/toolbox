# Plan: Screw dimensions visualizer

The first calculator. It isn't really a calculator: pick a screw type, thread size and length, and the page draws the screw (front view and top view) with labelled dimensions and tolerances, plus a table of the same values.

URL: `/toolbox/screws` (e.g. `/toolbox/screws?type=iso4762&size=M6&l=20`).

## Scope

| Topic | Decision |
|---|---|
| Screw types | Hexagon socket head cap screw, **ISO 4762** (DIN 912 replacement, practically identical). Hexagon socket countersunk head screw, **DIN 7991**. Its replacement ISO 10642 differs noticeably (larger head, different head height and thread length), and DIN 7991 is what suppliers like McMaster-Carr actually sell. Hexagon socket button head screw, **ISO 7380-1**. The page shows the old DIN number next to the ISO one where there is one. |
| Sizes | Metric coarse pitch: ISO 4762 M1.6 to M12, DIN 7991 M3 to M12, ISO 7380-1 M3 to M12. Smaller countersunk and button heads are only made to manufacturer standards and are left out. Fine pitch is not supported. The head and socket dimensions are the same as coarse pitch, so the drawing would be the same anyway. |
| Length | Dropdown of the standard nominal lengths for the selected type and size. |
| Thread length | Show reference thread length `b`, and draw the unthreaded shank on screws long enough to have one. Short screws are drawn fully threaded. `lg` and `ls` are not shown. |
| Tolerances | Min/max for every dimension the sources give limits for (head diameter, head height, socket s, socket depth t, length l, countersink angle). The thread class is shown as a label (`6g`) only, with no diameter limits. |
| Tolerance format | Nominal with deviations, upper first, e.g. `10 0/−0.22` (upper deviation over lower deviation in the drawing). Without a nominal, the max is the base. Dimensions with only one limit are shown as `min`/`max` (e.g. `t min 3`). |
| Drawing style | Standard drafting style. The thread is shown as a thin line at the minor diameter, with a thread-end line. There's no break line for long screws: the drawing scales to fit, and we'll see how it looks before adding one. |
| Views | Front view (side elevation, axis horizontal) and top view (looking down on the head: head outline and hex socket). |
| Table | Every dimension with nominal, min and max, next to the drawing. |
| Units | Millimetres only. |

## Data

### Sources

The standards are copyrighted and not freely available, so the tables are built from public supplier catalogues and reference pages, with at least two sources per standard where possible. Disagreements are resolved by majority and noted. The sources used are listed in a comment at the top of each data file; the details are in [Sources](#sources) below.

### Units: an exception to "SI internally"

ARCHITECTURE.md principle 4 says to store everything in base SI. This calculator stores **millimetres**:

- The data is a lookup table copied from mm tables. Converting every value to metres and back is pointless churn and makes the data hard to check against the source.
- There's no math on these values except subtracting lengths and placing them in the drawing.
- Imperial screws would be different screws with their own tables, not a unit conversion.

This is noted in a comment in the data file.

### Model

```ts
type ScrewType = 'iso4762' | 'din7991' | 'iso7380-1';

/** A dimension and its limits in mm (degrees for angles). At least one field is set. */
interface Dim {
  nom?: number;  // nominal, where the standard defines one
  min?: number;
  max?: number;
}

interface ScrewSize {
  size: string;            // 'M6'
  d: number;               // nominal thread diameter
  pitch: number;
  b: number;               // reference thread length
  fullThreadMaxL: number;  // nominal lengths up to and including this are threaded to the head
  lengths: readonly number[];  // standard nominal lengths
  dk: Dim; k: Dim; ds: Dim; da: Dim; r: Dim;  // head and shank
  s: Dim; e: Dim; t: Dim;                     // hex socket
  dw?: Dim; w?: Dim;       // cap and button heads: bearing face diameter, wall under socket
  rf?: Dim;                // button head: dome radius
  angle?: Dim; c?: Dim;    // countersunk: head angle, height of the cylindrical head edge
}
```

The length tolerance is the same for all three types: product grade A (ISO 4759-1), `js15` on the nominal length. It's calculated from the IT15 tolerance table rather than stored per length. Tests check the result against the l min/l max tables in the sources.

### Files

```
src/screws.html                  # thin entry page
src/calcs/screws/
  data/types.ts                  # Dim, ScrewSize, ScrewType
  data/helpers.ts                # columns(), LENGTH_SERIES, lengthRange()
  data/iso4762.ts                # dimension tables + sources comment
  data/din7991.ts
  data/iso7380-1.ts
  data/threads.ts                # fine pitches by size
  data/index.ts                  # screw type metadata (names, standards) + lookups
  data/data.test.ts              # data sanity checks + spot checks against sources
  calc.ts                        # pure functions: thread length, length tolerance,
                                 #   tolerance formatting
  calc.test.ts
  selection.ts                   # makes any type/size/length input valid (+ test)
  table.ts                       # dimension table rows and tooltip text (+ test)
  App.svelte                     # selectors, page layout
  DimensionTable.svelte          # dimension table with hover highlight and tooltips
  main.ts
  drawing/
    geometry.ts                  # drawing geometry (outlines in mm), plain run for the cut (+ test)
    dimensionStyle.ts            # generic dimensioning style: fonts, arrows, label placement
    layout.ts                    # screw labels, pads, scale and cut for both views (+ test)
    Drawing.svelte               # measures the width and lays out both views
    FrontView.svelte             # SVG front view
    TopView.svelte               # SVG top view
    Dimension.svelte             # linear/angle dimension with arrows and label
src/lib/
  url.ts                         # read/write query-string state (generic, reusable)
  format.ts                      # number formatting (trim trailing zeros, sign, − minus)
  components/Header.svelte       # top bar with links back to the main site and toolbox home
src/home/Home.svelte             # add a card for the calculator
```

`Dimension.svelte` (with `dimensionStyle.ts`, which has no screw code) may later move to `src/lib/` if another calculator needs dimensioned drawings. It stays local until then.

## Calculation (`calc.ts`)

All pure, no Svelte:

- `threadLength(screw, l)`: returns `null` (threaded to the head) if `l <= fullThreadMaxL`, otherwise `b`. `b` is measured from the screw tip. For the countersunk screw, `l` includes the head.
- `lengthTolerance(l)`: returns `Dim` (`js15`).
- `formatTol(dim)`: formats as `nom upper/lower` (e.g. `10 0/−0.22`, `5 +0.14/+0.02`, `20 ±0.42`), or `min x`/`max x` when there's only one limit. Uses the real minus sign.
- `frontGeometry(screw, l)` / `topGeometry(screw)`: outlines and reference points in mm (head profile, shank, thread minor-diameter line, thread end, socket depth line, chamfer). The Svelte views only scale and render these, which keeps the shapes testable.

Geometry details:

- **Cap head (ISO 4762):** cylinder `dk × k` with a small top chamfer, plus the head-to-shank fillet `r`. The socket depth is shown as hidden (dashed) lines in the front view.
- **Countersunk (DIN 7991):** cylindrical edge of height `c` at `dk`, then a 90° cone down to `d`. The angle is dimensioned in the drawing.
- **Button (ISO 7380-1):** a dome of radius `rf` over the head diameter `dk`, with height `k`.
- **Thread:** major diameter `d` (thick line), minor diameter approximately `d − 1.22687·P` (thin line), thread-end line at `l − b` from the bearing face (or none if fully threaded), and the end chamfer at 45° to the minor diameter.
- **Hex socket (top view):** hexagon with across-flats `s`. The top view also shows the head circle `dk`, and for cap screws the chamfer circle.

## Drawing (`FrontView.svelte`, `TopView.svelte`, `Dimension.svelte`)

- The views sit side by side in the order they would be in a projection: front view with the head on the left, top view to the left of it, centred on the same axis. They stack on narrow screens.
- Each view uses an SVG `viewBox` in mm, with padding for the dimensions, so the drawing scales to fit. Text and arrowheads keep a constant screen size by scaling them with the inverse of the mm-to-px factor (or by using `vector-effect: non-scaling-stroke` plus font sizes computed from the scale). This matters because M1.6×2.5 and M12×120 differ in size by about 40×.
- Dimensions:
  - Front view: `l` (overall, and for countersunk from the top of the head), `k`, `b` (thread length), `d` (thread `M6 – 6g`), `dk`, countersink angle, socket depth `t`.
  - Top view: `dk` (diameter), `s` (across flats), `e` (across corners, reference only).
- Line weights follow drafting conventions: thick visible lines, thin thread, centre lines (dash-dot) and hidden lines (dashed). Colours come from CSS variables in `base.css` so light and dark modes work.
- Hovering a row in the table highlights its dimension in the drawing, and vice versa. This is a small nice-to-have and can be dropped if it complicates things.

## UI (`App.svelte`)

- Top bar (`Header.svelte`), then a controls row: **Type** (segmented buttons or a select), **Size** (select), **Length** (select). If a size or length isn't valid for the new type, it changes to the nearest one that is.
- Below that, the drawing panel (two views), then the dimension table: symbol, description, nominal, min, max.
- State `{ type, size, l }` is kept in the URL with `history.replaceState`, read once on load.
- Footer note: "Dimensions compiled from public supplier data. Check against the standard before relying on them for critical work."

## Tests

- `data.test.ts`, for every type and size: `min ≤ nom ≤ max`, `e > s`, `dk > d`, lengths sorted and unique, `fullThreadMaxL` is in `lengths`, `b` is less than the longest partially threaded length, and spot checks against values taken directly from the sources.
- `calc.test.ts`: `threadLength`, `lengthTolerance` (against the source l min/max tables), `formatTol` edge cases (zero deviation, symmetric, min-only/max-only), and geometry (outline closed, thread end inside the shank, overall extent equals `l`, plus `k` for non-countersunk heads).

## Steps

1. **Data.** Write the data files and sanity tests.
2. **Shared lib.** `url.ts`, `format.ts`, `Header.svelte`.
3. **Calc.** Thread length, length tolerance, tolerance formatting, geometry, plus tests.
4. **Views.** `Dimension.svelte`, then the front and top views for the cap screw. After that, the countersunk and button heads.
5. **App.** Controls, URL state, table, layout, entry page and home card.
6. **Check.** Run it in a browser for each type at the smallest and largest sizes and lengths. Check the long-screw case (decide whether a break line is needed), and dark mode. Run `npm run check`, `npm run lint` and `npm test`.

## Open questions / later

- Break line for very long screws (decide after step 6).
- Whether to add `lg`/`ls`, 6g diameter limits, or fine pitch later.
- Export the drawing as SVG.

## Sources

These are compiled third-party tables, not the standard texts. Sources that agree cell for cell are treated as confirmed.

### ISO 4762 (cap head)

- **Dimensions:** [lz-engineering.com](https://lz-engineering.com/engineering-center/iso-4762/), [fasteners.eu](https://www.fasteners.eu/standards/iso/4762/) and [astma193b16.com](https://astma193b16.com/hexagon-socket-head-cap-screws-iso-4762-dimensions) agree on all of P, b, dk, k, s, e, t, ds, da, r, w and dw (min/max) for M1.6 to M12. The FastenerMart DIN 912 / ISO 4762 sheet (`docs/DIN912-Specifications.pdf`) agrees too. Its dk max is the knurled-head value (3.14 vs 3.00 plain for M1.6); the plain-head value is used.
- **Lengths:** [engineersedge.com](https://www.engineersedge.com/iso_socket_head_screw.htm) lists the nominal lengths for each size (M1.6 2.5–16 … M12 20–120).
- **Fully threaded:** the FastenerMart sheet gives the length from which each size is partially threaded (M3 from 25, M4/M5 from 30, M6 35, M8 40, M10 45, M12 55; M1.6 to M2.5 are always fully threaded).
- **Length tolerance:** FastenerMart and fasteners.eu l min/max tables, which match `js15`.

### DIN 7991 (countersunk)

- **Dimensions:** the Aramfix DIN 7991 data sheet (`docs/datasheet din 7991.pdf`), [fullerfasteners.com](https://fullerfasteners.com/tech/din-7991-specifications-hex-socket-countersunk-head-cap-screws/), [fasten.it](https://www.fasten.it/en/norms/norm/din_7991) and [fasteners.eu](http://www.fasteners.eu/standards/ISO/10642/) (which is labelled ISO 10642 but has DIN values) agree on P, b, dk, k max, s, e, t, ds, da, r and the 90° angle (+2°/0). The exception is Fuller's t min for M4: 1.55, where the others have 1.5. 1.5 is used.
- **Not given anywhere:** k min.
- **Lengths and fully threaded:** the Aramfix ls/lg table gives the lengths for each size (8 to 70 for M3–M12; there are no 45/55/65 rows) and which are fully threaded (`ls` = "–"). For example M3 is fully threaded up to 20, M6 up to 35 and M12 up to 50. The other sources' partial thread lengths match `l − lg max = b`.
- **b:** DIN 7991 b depends on length (l ≤ 125, 125 < l ≤ 200, > 200). All listed lengths are ≤ 70, so only the first value is stored.

### ISO 7380-1 (button head)

- **Dimensions:** [fasteners.eu](https://www.fasteners.eu/standards/iso/7380/), [westfieldfasteners.co.uk](https://www.westfieldfasteners.co.uk/Standards/ScrewBolt-SHBtn-M.html), [fasten.it](https://www.fasten.it/en/norms/norm/din_en_iso_7380-1), [fullerfasteners.com](https://fullerfasteners.com/tech/iso-7380-1-specifications-hex-socket-button-head-screws/) and the Inoxmare 7380 data sheet agree on P, b, dk, k, rf, s, e, t, da, dw and w for M3 to M12. The exception is Westfield's t min row, which is a copy of its w min row; the other four sources are used.
- **Lengths:** [normtorial.com](https://normtorial.com/screws/iso-7380-1/) gives a range for each size (M3 6–30 … M12 20–90), filled with the same preferred series as ISO 4762. Engineers Edge lists much shorter ranges (M3 6–12), which match the older ISO 7380:2004.
- **Fully threaded:** *assumption.* No source gives the rule. ISO 7380-1 uses the same `b` values as ISO 4762, so the ISO 4762 cutoffs are used.
- `dL` (ref) and `rt` are listed by fasteners.eu but nowhere defined, so they're left out.
