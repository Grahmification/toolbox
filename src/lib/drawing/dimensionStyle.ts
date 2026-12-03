// Dimensioning style for drawings, in px: label fonts, arrows, extension lines and the spacing
// between dimension rows, plus helpers that decide where a label goes (in a gap in the line, beside
// it, or past its end). Text is always horizontal (ANSI unidirectional style). Labels, arrows and
// spacing stay a constant size whatever the drawing's scale.

/** A label's value, with optional upper and lower deviations stacked after it. */
export interface LabelParts {
  readonly main: string;
  readonly upper?: string;
  readonly lower?: string;
}

/** Label font size, px. */
export const FONT = 12;
/** Font size of stacked deviations and subscripts, px. */
export const SMALL_FONT = 9;
/** How far a label reaches above its baseline (the upper deviation), px. */
export const ASCENT = 13;
/** How far a label reaches below its baseline (the lower deviation), px. */
export const DESCENT = 4;
/** Space between a dimension line and its label, px. */
export const LABEL_GAP = 3;
/** Depth a label takes beside its dimension line. */
export const LABEL_DEPTH = LABEL_GAP + ASCENT + DESCENT;
/** Distance from the drawing to the first dimension line, px. */
export const FIRST_ROW = 14;
/** Distance between rows of dimension lines, px. */
export const ROW = 28;
/** Arrowhead length and half-width, px. */
export const ARROW = 7;
export const ARROW_HALF_WIDTH = 2.5;
/** Gap between a feature and its extension line, and how far the line runs past the arrow, px. */
export const EXT_GAP = 2;
export const EXT_OVER = 3;

/** A dimension label: an optional symbol (`dk` is drawn as d with subscript k) and its value. */
export interface DimLabel {
  readonly symbol?: string;
  readonly parts: LabelParts;
}

/** Rough widths of a label's pieces in px, before the browser can measure them. */
export function estimateWidths(label: DimLabel): { symbol: number; main: number; dev: number } {
  const chars = (text: string | undefined, size: number) => (text ?? '').length * size * 0.58;
  const { symbol } = label;
  return {
    symbol: symbol ? chars(symbol[0], FONT) + chars(symbol.slice(1), SMALL_FONT) : 0,
    main: chars(label.parts.main, FONT),
    dev: Math.max(chars(label.parts.upper, SMALL_FONT), chars(label.parts.lower, SMALL_FONT)),
  };
}

/** Space between a label's symbol and value, and between the value and its deviations, px. */
export const SYMBOL_SPACE = 4;
export const DEV_SPACE = 2;

/** Total width of a label from the piece widths. */
export function labelWidth(widths: { symbol: number; main: number; dev: number }): number {
  return (
    (widths.symbol ? widths.symbol + SYMBOL_SPACE : 0) +
    widths.main +
    (widths.dev ? DEV_SPACE + widths.dev : 0)
  );
}

/** Rough total width of a label in px. */
export const estimateWidth = (label: DimLabel) => labelWidth(estimateWidths(label));

/** Space between a label and the ends of the gap it sits in, px. */
export const TEXT_PAD = 3;
/** Least space between a vertical dimension's label and the drawing, px. */
const LABEL_CLEARANCE = 8;

/**
 * Whether a label of `size` px (its extent along the line) fits in a gap in a dimension line
 * `span` px long, with arrows inside. Otherwise the label goes beside the line.
 */
export function fitsInLine(span: number, size: number): boolean {
  return span >= size + 2 * TEXT_PAD + 2 * ARROW + 4;
}

/** Whether a short dimension's arrows fit inside its extension lines. */
export const arrowsInside = (span: number) => span >= 2 * ARROW + 4;

/** Length of the line beyond the end arrow before an end label, px. */
const END_TAIL = 6;

/** Line beyond the end of a dimension, up to an end label: past the outside arrow if any, px. */
export const endTail = (span: number) => (arrowsInside(span) ? END_TAIL : ARROW + END_TAIL);

/**
 * How far a horizontal dimension's label reaches past its right end, when it doesn't fit in the
 * line and is set beyond the right arrow (`labelSide: 'end'`), px. 0 if it fits in the line.
 */
export function endLabelReach(span: number, labelW: number): number {
  if (fitsInLine(span, labelW)) return 0;
  return endTail(span) + TEXT_PAD + labelW;
}

/**
 * Placement of a vertical dimension whose features span `span` px. Text is always horizontal
 * (ANSI style), so the line has to sit far enough out to clear it:
 * - `offset`: distance from the drawing to the dimension line;
 * - `near` / `far`: how far the label reaches from the line towards / away from the drawing.
 */
export function verticalDim(label: DimLabel, span: number) {
  const w = estimateWidth(label);
  if (fitsInLine(span, ASCENT + DESCENT)) {
    return { offset: Math.max(FIRST_ROW, LABEL_CLEARANCE + w / 2), near: w / 2, far: w / 2 };
  }
  return { offset: FIRST_ROW, near: 0, far: LABEL_GAP + w };
}
