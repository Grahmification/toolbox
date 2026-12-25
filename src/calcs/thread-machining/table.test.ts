import { describe, expect, it } from 'vitest';
import { readInputs } from './inputs';
import { calculate } from './results';
import { externalRows, internalRows, linked } from './table';

const { basic, external, internal } = calculate(readInputs(new URLSearchParams()));

describe('table rows', () => {
  it('list the screw and nut diameters', () => {
    expect(externalRows(basic, external).map((r) => r.symbol)).toEqual(['d', 'd2', 'd3', 'R']);
    expect(internalRows(basic, internal).map((r) => r.symbol)).toEqual(['D', 'D2', 'D1']);
  });

  it('give the basic size, limits and target', () => {
    const pitch = externalRows(basic, external)[1];
    expect(pitch?.dim).toEqual({ nom: 9.026, min: 8.862, max: 8.994 });
    expect(pitch?.target).toBeCloseTo(8.928, 9);
  });

  it('leave out limits and targets that do not exist', () => {
    expect(internalRows(basic, internal)[0]?.dim).toEqual({ nom: 10, min: 10 });
    expect(externalRows(basic, external)[2]?.target).toBeUndefined();
  });

  it('highlight with the drawing only when linked', () => {
    const rows = internalRows(basic, internal);
    expect(rows.every((r) => r.name === undefined)).toBe(true);
    expect(linked(rows).map((r) => r.name)).toEqual(['D', 'D2', 'D1']);
  });
});
