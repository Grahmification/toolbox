import { describe, expect, it } from 'vitest';
import { numberParam, readParams, toSearch } from './url';

describe('numberParam', () => {
  const params = readParams('?l=20&d=2.5&bad=abc&empty=&inf=Infinity');

  it('reads numbers', () => {
    expect(numberParam(params, 'l')).toBe(20);
    expect(numberParam(params, 'd')).toBe(2.5);
  });

  it('returns undefined for missing, empty and non-numeric values', () => {
    expect(numberParam(params, 'missing')).toBeUndefined();
    expect(numberParam(params, 'empty')).toBeUndefined();
    expect(numberParam(params, 'bad')).toBeUndefined();
    expect(numberParam(params, 'inf')).toBeUndefined();
  });
});

describe('toSearch', () => {
  it('keeps key order and stringifies values', () => {
    expect(toSearch({ type: 'iso4762', size: 'M6', l: 20, full: true })).toBe(
      '?type=iso4762&size=M6&l=20&full=true',
    );
  });

  it('leaves out null, undefined and empty values', () => {
    expect(toSearch({ a: null, b: undefined, c: '', d: 0 })).toBe('?d=0');
  });

  it('returns an empty string when there is nothing to write', () => {
    expect(toSearch({})).toBe('');
  });

  it('encodes special characters and round-trips through readParams', () => {
    const search = toSearch({ type: 'iso7380-1', note: 'a&b c' });
    const params = readParams(search);
    expect(params.get('type')).toBe('iso7380-1');
    expect(params.get('note')).toBe('a&b c');
  });
});
