import { describe, expect, it } from 'vitest';
import { toSearch } from '../../lib/url';
import { inputParams, readInputs, sizeProblem } from './inputs';

const read = (search: string) => readInputs(new URLSearchParams(search));

describe('readInputs', () => {
  it('defaults to M10 × 1.5, 6g/6H without coating', () => {
    expect(inputParams(read(''))).toMatchObject({ d: 10, p: 1.5, ext: '6g', int: '6H' });
    expect(read('')).toMatchObject({ externalCoating: 0, wire: null, cutter: null, tipFlat: null });
  });

  it('replaces invalid values with defaults', () => {
    expect(read('?d=-3&p=0.01&ext=5g&int=6g&intcoat=x&wire=0')).toEqual(read(''));
  });

  it('survives a round trip through the URL', () => {
    const search = '?d=13.7&p=0.8&ext=5g6g&int=6G&extcoat=8&intcoat=2.5&wire=0.5&cutter=6&tip=0';
    expect(toSearch(inputParams(read(search)))).toBe(search);
  });
});

describe('sizeProblem', () => {
  it('rejects pitches over half the diameter', () => {
    expect(sizeProblem(10, 5)).toBeNull();
    expect(sizeProblem(10, 5.1)).toMatch(/too large/);
  });
});
