# Plan: Thread machining calculator

Enter any diameter, pitch and tolerance classes and get the limits for a mating screw and nut thread, a drawing of the engaged profiles with tolerance bands, over-wire measurements and thread milling path values.

URL: `/toolbox/thread-machining` (e.g. `/toolbox/thread-machining?d=13.7&p=0.8&ext=6g&int=6H`).

## Scope

| Topic | Decision |
|---|---|
| Standard | ISO metric (60°, ISO 68-1 / ISO 965-1), single start. Unified inch is the likely next one, then possibly trapezoidal/ACME. |
| Threads shown | External and internal together, with the clearance between them. |
| Size | Any diameter and pitch. A preset list of standard sizes (coarse and fine) fills in both. Non-standard combinations are allowed and flagged. |
| Tolerance classes | Separate grade and position. External: pitch diameter grade 3 to 9, major diameter grade 4, 6 or 8, position e, f, g or h. Internal: both grades 4 to 8, position G or H. Mixed grades such as 5g6g are allowed. Defaults 6g and 6H. |
| Target size | The middle of each tolerance band. Used for the measuring and milling values. |
| Coating | Thickness per surface, separately for the screw and nut, default 0. The selected class applies to the **finished, coated** thread, and the page shows the sizes to machine before coating. |
| Measuring | Three-wire method, with best wire size and an optional actual wire size. Thread micrometers use the pitch diameter limits directly. |
| Thread milling | Path values for a single-profile cutter, given its diameter and tip flat. No G-code yet, but it should be easy to add. |
| Units | Millimetres, as on the other pages. |

Not included: turning infeed and pass schedules, tap drills, measuring internal threads over balls, multi-start threads, extra clearance, length of engagement.

## Math

`H = (√3/2)·P`. Deviations and tolerances are in µm, with P and d in mm.

### Basic sizes

| Size | Formula |
|---|---|
| Pitch diameter d2, D2 | `d − 0.649519·P` |
| Internal minor D1 | `d − 1.082532·P` |
| External minor d3, rounded root at H/6 | `d − 1.226869·P` |

### Tolerances (ISO 965-1)

| Value | Formula |
|---|---|
| Position g, G | `15 + 11·P` (negative for g, positive for G) |
| Position f | `−(30 + 11·P)` |
| Position e | `−(50 + 11·P)` |
| Position h, H | 0 |
| External major, grade 6 | `180·P^(2/3) − 3.15/√P` |
| External pitch, grade 6 (`Td2(6)`) | `90·P^0.4·d^0.1`, where d is the geometric mean of the ISO diameter range |
| Internal minor, grade 6 | `433·P − 190·P^1.22` for P up to 0.8, `230·P^0.7` for P of 1 and above |

Multipliers for other grades:

| Tolerance | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|
| External major | | 0.63 | | 1 | | 1.6 | |
| External pitch | 0.5 | 0.63 | 0.8 | 1 | 1.25 | 1.6 | 2 |
| Internal minor | | 0.63 | 0.8 | 1 | 1.25 | 1.6 | |
| Internal pitch, × `Td2(6)` | | 0.85 | 1.06 | 1.32 | 1.7 | 2.12 | |

- The published values are rounded to the R40 preferred numbers, with some exceptions. So the **published tables are stored as data and used wherever they have a value**. The formulas cover everything else, rounded to R40 the same way, and those results are marked "calculated". This reproduces about 88% of the published values exactly (the unrounded formulas about 14%); the worst differences are around 7 to 11%.
- A dash in the tables means the standard leaves that grade out as too coarse for the pitch. Those values are still calculated, but marked "excluded" so the page can warn about them.
- ISO diameter ranges: 0.99, 1.4, 2.8, 5.6, 11.2, 22.4, 45, 90, 180, 355 mm (over the lower limit, up to and including the upper).
- The internal minor formula has a gap between P = 0.8 and 1. Interpolate across it.
- Diameters outside 0.99 to 355 mm use the actual diameter in the formula and get a stronger warning.
- Reject inputs with no sensible thread, such as a pitch so large that the minor diameter is near zero.

### Limits the standard leaves open

- **External minor diameter:** has no tolerance grade. Show the max from the H/6 rounded root (`d2 max − 0.577350·P`) and the min from the smallest allowed root radius, 0.125·P (`d2 min − 0.616025·P`). A tooltip explains both.
- **Internal major diameter:** min only.

### Coating

For thickness `t` per surface, the 60° flanks move the pitch diameter by `4·t` and the major and minor diameters by `2·t`. The external thread is machined smaller and the internal thread larger. The thickness is treated as a single uniform value. The page says that coating variation uses up part of the tolerance.

### Three-wire measurement

- Best wire: `W = 0.577350·P`.
- Reading: `M = d2 + 3·W − 0.866025·P`, plus the usual small lead angle correction.
- Give M at min, target and max d2, both before coating and finished when there is a coating.
- For an entered wire size, warn if it touches the flanks too near the crest or root, or sits below the crest.

### Thread milling

For a 60° cutter of diameter `Dc` with tip flat `w`, cutting to the target pitch diameter before coating:

- Depth of the tip past the pitch line: `h = (√3/2)·(P/2 − w)`.
- **External:** root diameter `d2 − 2·h`, path diameter `root + Dc`.
- **Internal:** root diameter `D2 + 2·h`, path diameter `root − Dc`.
- Also show the radial depth from the blank or bore, axial travel per turn (P), and the lead angle.

`w = P/8` puts the internal root exactly at the basic major diameter, and `w = P/4` puts the external root at the basic d1. Both are useful tests.

Warnings:

- The tip is too wide, so the root isn't cleared and the mating crest could touch. This is stricter for the internal thread, at about P/8. The external limit is the basic D1 plus the deviation (`clearRoot`), about P/4. That is above the rounded-root maximum in the table, so a root between the two gives no warning.
- The tip is too narrow, so the external root is deeper than its minimum.
- The cutter doesn't fit the bore, or is large compared with it. A large cutter on a helical path also cuts into the flanks of an internal thread. Start with a rule of thumb (over about 2/3 of the diameter) rather than calculating the error.

## Design for other standards

- `calc` works from a **profile** (flank angle, crest and root truncations) and a set of **limits**. Only the ISO files know the ISO formulas, tables, classes and presets.
- Unified inch then needs its own tolerance formulas, classes (2A/2B), presets, and inch and TPI display. The profile, wire, milling and drawing code can stay as it is.
- ACME also needs its angle and truncations to come from the profile. So nothing outside the profile code may assume 60°. The constants above are the 60° case of general formulas.
- Don't add a standard selector or a generic plug-in layer until a second standard exists.

## Page layout

Settled at step 3: inputs and drawing at the top, with dimensions, measuring and thread milling as tabs below. The selected tab goes in the URL. Each tab is its own component taking the results as props.

```
┌ Inputs: preset | diameter | pitch | external class | internal class | coating ┐
├ Drawing: engaged profiles with tolerance bands                                ┤
├ Dimensions: external and internal tables                                      ┤   ← tabs
├ Measuring: wire size, reading over wires                                      ┤
└ Thread milling: cutter diameter, tip flat → path diameters                    ┘
```

- **Tables:** basic, min, target and max for major, pitch and minor diameter. With a coating, add the sizes to machine. Also show the pitch diameter clearance, min and max.
- **Status notes** near the inputs: non-standard size, calculated tolerances, and class and pitch combinations the standard doesn't tabulate.
- All inputs go in the URL, including wire size and cutter.

## Drawing

- Section along the axis, zoomed in on about two pitches with the nut above and the screw below. The thread axis is off the drawing, so each diameter is a level line from its feature to a label beside the section (screw left, nut right, like the tables). This replaced dimension lines from a broken-off centre line, which need too much width on phones.
- Tolerance bands at **true scale**. On M10 × 1.5 at 200 px per pitch, the 0.132 mm external pitch tolerance is about 18 px and the 0.032 mm allowance about 4 px, so no exaggeration is needed.
- Each part is solid at its minimum material, with the band up to its maximum material shaded. The basic profile is a thin line. Show finished sizes, not pre-coating sizes.
- Dimensions for d, d2, d3, D, D2, D1, P and the 60° angle, highlighting together with the table as on the other pages.
- Narrow screens show fewer pitches rather than shrinking the bands.

## Files

```
src/thread-machining.html
src/calcs/thread-machining/
  iso/tables.ts                # published tolerance tables
  iso/tolerances.ts (+ test)   # table lookup, formulas and grade multipliers
  iso/classes.ts (+ test)      # parse and format classes such as 5g6g
  iso/presets.ts (+ test)      # standard sizes and pitches
  iso/thread.ts                # ISO profile, and tolerances of a class in mm with their sources
  iso/published.fixture.ts     # published 6g and 6H limits shared by the tests
  profile.ts (+ test)          # basic sizes from an angle and truncations
  results.ts (+ test)          # everything the page shows, from its inputs
  limits.ts (+ test)           # limits, targets, clearance and coating
  wires.ts (+ test)            # three-wire measurement
  milling.ts (+ test)          # thread mill path values and warnings
  inputs.ts (+ test)           # URL and form values to valid inputs
  table.ts (+ test)            # table rows and tooltips
  ClassInput.svelte, Dimensions.svelte, Measuring.svelte, Milling.svelte
  App.svelte, main.ts
  drawing/geometry.ts (+ test), layout.ts (+ test), Drawing.svelte
src/lib/components/NumberInput.svelte
src/lib/components/DimensionTable.svelte   # add an optional target column and title
src/home/Home.svelte                       # add a card
```

`milling.ts` returns plain numbers (path radius, root diameter, pitch, depth), so a later G-code generator can use it directly.

Reuse `Dim`, `formatNumber`, `writeParams`, `Dimension.svelte` and the part drawing styles from `src/lib/`. Code comments describe data sources generically and don't mention these docs.

## Steps

1. **Tolerance data (done).** Collect the published tables from at least two agreeing sources, check the formulas and multipliers above against them, and write `iso/` with tests.
2. **Calculations (done).** Profile, limits, coating, wires and milling, with tests.
3. **Layout mock-up (done: tabs).** A working page with real numbers and plain styling, with a placeholder for the drawing. Compare the scrolling and tabbed versions in the browser. **Graham picks one before going on.**
4. **Drawing (done).** Geometry and layout with tests, then the view and highlighting.
5. **Finish the page (done).** Warnings, tooltips, URL state, footer note and home card.
6. **Check in the browser (done).** M1.6, M10 and M100, a custom size, a coated thread, light and dark, narrow and wide.

## Reference values for tests

M10 × 1.5, 6g/6H, in mm:

| Diameter | External 6g | Internal 6H |
|---|---|---|
| Major | 9.732 to 9.968 | min 10.000 |
| Pitch | 8.862 to 8.994 | 9.026 to 9.206 |
| Minor | see "Limits the standard leaves open" | 8.376 to 8.676 |

Step 1 confirmed these, the formulas and the multipliers. `iso/tolerances.test.ts` has 17 sizes from M1.6 to M64, coarse and fine, that can be reused for `limits.ts`. Published limits use basic diameters rounded to 0.001 mm before the tolerances are applied.

## Sources

- Tolerances: [IS 14962-1:2001](https://law.resource.org/pub/in/bis/S01/is.14962.1.2001.pdf) (identical to ISO 965-1:1998), read from the page scans. Compared by script with the text of a BSI printing of the same edition and of ISO 965-1:2013. All values agree. The 2013 text cuts off the last column for the smallest external pitch diameters, so those rows were compared with the BSI printing. Some columns were compared separately because the text loses the row alignment.
- The 2013 edition adds external positions a to d for pitches of 1 mm and above. Not included here.
- Limits used in tests: [IS 14962-2:2001](https://law.resource.org/pub/in/bis/S01/is.14962.2.2001.pdf) (ISO 965-2:1998).
- Standard sizes: [IS 4218-2:2001](https://law.resource.org/pub/in/bis/S01/is.4218.2.2001.pdf) (ISO 261:1998), one source only. Every size also has a row in the tolerance tables, which is tested.
