import { describe, expect, it } from 'vitest';
import { resolveSelection } from './selection';

const pick = (type?: string | null, size?: string | null) => {
  const s = resolveSelection(type, size);
  return [s.type, s.nut.size];
};

describe('resolveSelection', () => {
  it('keeps a valid selection', () => {
    expect(pick('din985', 'M8')).toEqual(['din985', 'M8']);
    expect(pick('din439b', 'M1.6')).toEqual(['din439b', 'M1.6']);
  });

  it('defaults to DIN 934 M6', () => {
    expect(pick()).toEqual(['din934', 'M6']);
    expect(pick('nonsense', 'M99x')).toEqual(['din934', 'M6']);
  });

  it('picks the nearest size the type has', () => {
    // The nylon-insert nut starts at M3.
    expect(pick('din985', 'M1.6')).toEqual(['din985', 'M3']);
    expect(pick('din985', 'M2.5')).toEqual(['din985', 'M3']);
    expect(pick('din934', 'M7')[1]).toBe('M6');
    expect(pick('din934', 'M20')[1]).toBe('M12');
  });
});
