import { describe, expect, it } from 'vitest';
import { columns } from './columns';

describe('columns', () => {
  it('turns rows into columns', () => {
    expect(columns({ a: [1, 2], b: [3, 4] }, 2)).toEqual([
      { a: 1, b: 3 },
      { a: 2, b: 4 },
    ]);
  });

  it('rejects rows of the wrong length', () => {
    expect(() => columns({ a: [1, 2], b: [3] }, 2)).toThrow(/'b'/);
  });
});
