import { describe, expect, it } from 'vitest';
import { formatNumber, MINUS } from './format';

describe('formatNumber', () => {
  it.each([
    [10, '10'],
    [0.2, '0.2'],
    [5.14, '5.14'],
    [-0.22, `${MINUS}0.22`],
    [0.1 + 0.2, '0.3'],
    [2.5, '2.5'],
    [1234.5, '1234.5'],
  ])('formats %d as %s', (value, expected) => {
    expect(formatNumber(value)).toBe(expected);
  });

  it('rounds to maxDecimals and trims trailing zeros', () => {
    expect(formatNumber(1.23456)).toBe('1.235');
    expect(formatNumber(1.23456, { maxDecimals: 1 })).toBe('1.2');
    expect(formatNumber(1.96, { maxDecimals: 1 })).toBe('2');
    expect(formatNumber(1.5, { maxDecimals: 0 })).toBe('2');
  });

  it('shows a plus sign only when asked, and never on zero', () => {
    expect(formatNumber(0.14, { sign: true })).toBe('+0.14');
    expect(formatNumber(-0.14, { sign: true })).toBe(`${MINUS}0.14`);
    expect(formatNumber(0, { sign: true })).toBe('0');
    expect(formatNumber(0.14)).toBe('0.14');
  });

  it('formats negative zero and values that round to zero as 0', () => {
    expect(formatNumber(-0)).toBe('0');
    expect(formatNumber(-0.0001)).toBe('0');
    expect(formatNumber(0.0001, { sign: true })).toBe('0');
  });

  it('formats non-finite values', () => {
    expect(formatNumber(Infinity)).toBe('Infinity');
    expect(formatNumber(-Infinity)).toBe(`${MINUS}Infinity`);
    expect(formatNumber(NaN)).toBe('NaN');
  });
});
