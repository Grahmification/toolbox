import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EXTERNAL,
  DEFAULT_INTERNAL,
  formatClass,
  parseExternalClass,
  parseInternalClass,
} from './classes';

describe('parseExternalClass', () => {
  it('reads single and mixed grades, pitch diameter first', () => {
    expect(parseExternalClass('6g')).toEqual(DEFAULT_EXTERNAL);
    expect(parseExternalClass('5g6g')).toEqual({ pitch: 5, major: 6, position: 'g' });
    expect(parseExternalClass(' 3h4h ')).toEqual({ pitch: 3, major: 4, position: 'h' });
    expect(parseExternalClass('9e8e')).toEqual({ pitch: 9, major: 8, position: 'e' });
  });

  it.each(['', '6', 'g', '6G', '6H', '5g', '7g', '6g5g', '5g6h', '6d', '10g', '2g6g', '6g6g6g'])(
    'rejects %j',
    (text) => expect(parseExternalClass(text)).toBeNull(),
  );
});

describe('parseInternalClass', () => {
  it('reads single and mixed grades, pitch diameter first', () => {
    expect(parseInternalClass('6H')).toEqual(DEFAULT_INTERNAL);
    expect(parseInternalClass('4H5H')).toEqual({ pitch: 4, minor: 5, position: 'H' });
    expect(parseInternalClass('7G')).toEqual({ pitch: 7, minor: 7, position: 'G' });
  });

  it.each(['', '6h', '6g', '3H', '9H', '5H6G', 'H6'])('rejects %j', (text) =>
    expect(parseInternalClass(text)).toBeNull(),
  );
});

describe('formatClass', () => {
  it.each(['6g', '5g6g', '4h', '9e8e'])('round-trips %s', (text) => {
    const cls = parseExternalClass(text);
    expect(cls && formatClass(cls)).toBe(text);
  });

  it.each(['6H', '4H5H', '8G'])('round-trips %s', (text) => {
    const cls = parseInternalClass(text);
    expect(cls && formatClass(cls)).toBe(text);
  });

  it('shortens repeated grades', () => {
    const cls = parseExternalClass('6g6g');
    expect(cls && formatClass(cls)).toBe('6g');
  });
});
