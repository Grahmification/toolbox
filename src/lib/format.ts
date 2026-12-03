/** The real minus sign (U+2212), which lines up with the plus sign and digits. */
export const MINUS = '−';

export interface NumberFormat {
  /** Most decimal places to show; trailing zeros are trimmed. Default 3. */
  maxDecimals?: number;
  /** Show `+` on positive numbers. Zero never gets a sign. Default false. */
  sign?: boolean;
}

/**
 * Formats a number with trailing zeros trimmed and a real minus sign, e.g. `0.2`, `−0.22`,
 * `+0.14`. Rounding to `maxDecimals` also hides floating-point noise like `0.30000000000000004`.
 */
export function formatNumber(value: number, { maxDecimals = 3, sign = false }: NumberFormat = {}) {
  if (!Number.isFinite(value)) return String(value).replace('-', MINUS);
  // toFixed then Number() trims trailing zeros. Adding 0 turns −0 into 0.
  const rounded = Number(value.toFixed(maxDecimals)) + 0;
  const digits = String(Math.abs(rounded));
  if (rounded < 0) return MINUS + digits;
  if (rounded > 0 && sign) return '+' + digits;
  return digits;
}
