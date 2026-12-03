import { describe, expect, it } from 'vitest';
import { getNut, NUT_TYPES, type NutType } from './data';
import { dimensionRows } from './table';

function rows(type: NutType, size: string) {
  const nut = getNut(type, size);
  if (!nut) throw new Error(`No ${type} ${size}`);
  return dimensionRows(type, nut);
}

const symbols = (list: ReturnType<typeof rows>) => list.map((r) => r.symbol);
const row = (list: ReturnType<typeof rows>, symbol: string) => {
  const r = list.find((x) => x.symbol === symbol);
  if (!r) throw new Error(`No row ${symbol}`);
  return r;
};

describe('dimensionRows', () => {
  it('lists the rows in order, with h only for the nylon-insert nut', () => {
    expect(symbols(rows('din934', 'M6'))).toEqual(['d', 's', 'e', 'm', 'mw', 'dw', 'da']);
    expect(symbols(rows('din439b', 'M6'))).toEqual(['d', 's', 'e', 'm', 'mw', 'dw', 'da']);
    expect(symbols(rows('din985', 'M6'))).toEqual(['d', 's', 'e', 'm', 'h', 'mw', 'dw', 'da']);
  });

  it('shows the pitch and 6H in the thread row, with a fine-pitch note from M8', () => {
    const m6 = row(rows('din934', 'M6'), 'd');
    expect(m6.text).toBe('M6 × 1 – 6H');
    expect(m6.note).toBeUndefined();
    expect(row(rows('din934', 'M1.6'), 'd').text).toBe('M1.6 × 0.35 – 6H');
    expect(row(rows('din985', 'M12'), 'd').note).toBe('coarse; fine: 1.5, 1.25');
  });

  it('says m is only the hex part on the nylon-insert nut', () => {
    expect(row(rows('din934', 'M6'), 'm').description).toBe('Height');
    expect(row(rows('din985', 'M6'), 'm').description).toMatch(/hex part/);
  });

  it('names the drawn rows, and explains the others in a hint', () => {
    for (const t of NUT_TYPES) {
      for (const nut of t.sizes) {
        for (const r of dimensionRows(t.type, nut)) {
          expect(Boolean(r.name) !== Boolean(r.hint)).toBe(true);
          expect(r.dim !== undefined || r.text !== undefined).toBe(true);
        }
      }
    }
    const drawn = rows('din985', 'M6')
      .filter((r) => r.name)
      .map((r) => r.name);
    expect(drawn).toEqual(['s', 'e', 'm', 'h']);
  });

  it('takes the values straight from the data', () => {
    const nut = getNut('din934', 'M10')!;
    const list = dimensionRows('din934', nut);
    expect(row(list, 's').dim).toBe(nut.s);
    expect(row(list, 'da').dim).toEqual({ min: 10, max: 10.8 });
  });
});
