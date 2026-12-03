import { describe, expect, it } from 'vitest';
import { resolveSelection } from './selection';

const pick = (type?: string | null, size?: string | null, l?: number | null) => {
  const s = resolveSelection(type, size, l);
  return [s.type, s.screw.size, s.l];
};

describe('resolveSelection', () => {
  it('keeps a valid selection', () => {
    expect(pick('din7991', 'M8', 30)).toEqual(['din7991', 'M8', 30]);
  });

  it('defaults to ISO 4762 M6 × 20', () => {
    expect(pick()).toEqual(['iso4762', 'M6', 20]);
    expect(pick('nonsense', 'M99x', Number.NaN)).toEqual(['iso4762', 'M6', 20]);
  });

  it('picks the nearest size the type has', () => {
    // Countersunk and button heads start at M3.
    expect(pick('din7991', 'M1.6', 5)).toEqual(['din7991', 'M3', 8]);
    expect(pick('iso7380-1', 'M2.5', 6)).toEqual(['iso7380-1', 'M3', 6]);
    // Unknown size names fall back by diameter.
    expect(pick('iso4762', 'M7', 20)[1]).toBe('M6');
    expect(pick('iso4762', 'M20', 20)[1]).toBe('M12');
  });

  it('picks the nearest standard length, the shorter one on a tie', () => {
    expect(pick('iso4762', 'M6', 21)[2]).toBe(20);
    expect(pick('iso4762', 'M6', 500)[2]).toBe(60);
    expect(pick('iso4762', 'M6', 1)[2]).toBe(10);
    // M6 lengths include 25 and 30.
    expect(pick('iso4762', 'M6', 27.5)[2]).toBe(25);
  });
});
