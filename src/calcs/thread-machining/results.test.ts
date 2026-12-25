import { describe, expect, it } from 'vitest';
import { readInputs } from './inputs';
import { STANDARD_SIZES, standardPitches } from './iso/presets';
import { calculate } from './results';

const run = (search: string) => calculate(readInputs(new URLSearchParams(search)));

describe('calculate', () => {
  it('takes coating thickness in µm', () => {
    const { external, externalMachined, internal, internalMachined } = run('?extcoat=8');
    expect(externalMachined.pitch.max).toBeCloseTo(external.pitch.max - 0.032, 9);
    expect(internalMachined).toEqual(internal);
  });

  it('flags sizes and tolerances outside the standard', () => {
    expect(run('')).toMatchObject({ standard: true, calculated: false, excluded: false });
    expect(run('?d=13.7&p=0.8')).toMatchObject({ standard: false, calculated: true });
    expect(run('?d=355&p=6').outsideStandard).toBe(false);
    expect(run('?d=400&p=6').outsideStandard).toBe(true);
  });

  it('gives a range of wires that all work, for every standard size', () => {
    for (const size of STANDARD_SIZES) {
      for (const pitch of standardPitches(size)) {
        for (const coating of [0, 5]) {
          const search = `?d=${size.d}&p=${pitch}&extcoat=${coating}`;
          const { min, max } = run(search).wires.range;
          expect(min, search).toBeLessThan(max);
          const warnings = (wire: number) => {
            const { finished, machined } = run(`${search}&wire=${wire}`).wires;
            return [...finished.warnings, ...machined.warnings];
          };
          expect(warnings(min), search).toEqual([]);
          expect(warnings(max), search).toEqual([]);
          expect(warnings(min - 0.0011), search).not.toEqual([]);
          expect(warnings(max + 0.0011), search).not.toEqual([]);
        }
      }
    }
  });

  it('suggests a cutter that works for every standard size', () => {
    for (const size of STANDARD_SIZES) {
      for (const pitch of standardPitches(size)) {
        const { milling } = run(`?d=${size.d}&p=${pitch}`);
        const warnings = [...milling.external.warnings, ...milling.internal.warnings];
        expect(warnings, `M${size.d} × ${pitch}`).toEqual([]);
      }
    }
  });
});
