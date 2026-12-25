import { describe, expect, it } from 'vitest';
import { estimateWidth } from '../../../lib/drawing/dimensionStyle';
import { readInputs } from '../inputs';
import { ISO_FORM } from '../iso/thread';
import { calculate } from '../results';
import { drawingLayout } from './layout';

function layout(search: string, width: number) {
  const inputs = readInputs(new URLSearchParams(search));
  const { basic, external, internal } = calculate(inputs);
  return {
    pitch: inputs.pitch,
    ...drawingLayout(ISO_FORM, inputs.pitch, basic, external, internal, width),
  };
}

const SIZES = ['?d=1&p=0.2', '?d=1.6&p=0.35', '', '?d=100&p=6', '?d=300&p=8&ext=9g8g&int=8G'];

describe('drawingLayout', () => {
  it.each(SIZES)('keeps the labels inside the drawing: %s', (search) => {
    for (const width of [340, 600, 1150]) {
      for (const { shape, label } of layout(search, width).dims) {
        if (shape.kind !== 'level') continue;
        const reach = estimateWidth(label);
        if (shape.to < width / 2) expect(shape.to - reach).toBeGreaterThan(0);
        else expect(shape.to + reach).toBeLessThan(width);
      }
    }
  });

  it.each(SIZES)('keeps the labels on each side apart: %s', (search) => {
    for (const width of [340, 600, 1150]) {
      const { dims } = layout(search, width);
      const ys = (names: string[]) =>
        dims.flatMap(({ name, shape }) =>
          shape.kind === 'level' && names.includes(name) ? [shape.from.y] : [],
        );
      for (const [a, b, c] of [ys(['d', 'd2', 'd3']), ys(['D', 'D2', 'D1'])]) {
        expect(b! - a!).toBeGreaterThan(17);
        expect(c! - b!).toBeGreaterThan(17);
      }
    }
  });

  it('shows fewer pitches when narrow', () => {
    const pitches = (width: number) => {
      const { halfLength, pitch } = layout('', width);
      return (2 * halfLength) / pitch;
    };
    expect(pitches(340)).toBeCloseTo(1.2, 6);
    expect(pitches(1150)).toBeCloseTo(2.4, 6);
  });
});
