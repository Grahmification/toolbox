import { describe, expect, it } from 'vitest';
import { getScrew, SCREW_TYPES, type ScrewType } from './data';
import { dimensionRows } from './table';

function rows(type: ScrewType, size: string, l: number) {
  const screw = getScrew(type, size);
  if (!screw) throw new Error(`No ${type} ${size}`);
  return dimensionRows(type, screw, l);
}

const row = (list: ReturnType<typeof rows>, symbol: string) => {
  const r = list.find((x) => x.symbol === symbol);
  if (!r) throw new Error(`No row ${symbol}`);
  return r;
};

describe('dimensionRows', () => {
  it('gives b as text with a hint when fully threaded, and as a drawn value otherwise', () => {
    const full = row(rows('iso4762', 'M6', 20), 'b');
    expect(full.text).toBe('Fully threaded');
    expect(full.name).toBeUndefined();
    expect(full.hint).toBeTruthy();

    const partial = row(rows('iso4762', 'M6', 100), 'b');
    expect(partial).toMatchObject({ name: 'b', dim: { nom: 24 } });
    expect(partial.text).toBeUndefined();
    expect(partial.hint).toBeUndefined();
  });

  it('shows the pitch in the thread row, with a fine-pitch note from M8', () => {
    const m6 = row(rows('iso4762', 'M6', 20), 'd');
    expect(m6.text).toBe('M6 × 1 – 6g');
    expect(m6.note).toBeUndefined();
    expect(row(rows('iso4762', 'M8', 20), 'd').note).toBe('coarse; fine: 1');
    expect(row(rows('iso4762', 'M10', 20), 'd')).toMatchObject({
      text: 'M10 × 1.5 – 6g',
      note: 'coarse; fine: 1.25, 1',
    });
  });

  it('has an angle row only for the countersunk head', () => {
    expect(rows('din7991', 'M6', 20).some((r) => r.name === 'angle')).toBe(true);
    expect(rows('iso4762', 'M6', 20).some((r) => r.name === 'angle')).toBe(false);
    expect(rows('iso7380-1', 'M6', 20).some((r) => r.name === 'angle')).toBe(false);
  });

  it('says the countersunk length includes the head', () => {
    expect(row(rows('din7991', 'M6', 20), 'l').description).toBe('Length, including head');
    expect(row(rows('iso4762', 'M6', 20), 'l').description).toBe('Length');
  });

  it('gives every undrawn row a hint and no drawn row one, with unique symbols', () => {
    for (const { type, sizes } of SCREW_TYPES) {
      for (const s of sizes) {
        for (const l of [s.lengths[0]!, s.lengths.at(-1)!]) {
          const list = dimensionRows(type, s, l);
          expect(new Set(list.map((r) => r.symbol)).size).toBe(list.length);
          for (const r of list) {
            if (r.name) expect(r.hint).toBeUndefined();
            else expect(r.hint, `${type} ${s.size}x${l} ${r.symbol}`).toBeTruthy();
          }
        }
      }
    }
  });
});
