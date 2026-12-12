import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PAINT_INPUTS,
  calculatePaint,
  recommendOptimalTins,
} from '../src/shared/paint.ts';

describe('paint calculator', () => {
  it('calculates room wall area, door/window deductions, coats, and litres accurately', () => {
    const res = calculatePaint({
      ...DEFAULT_PAINT_INPUTS,
      length: 4,
      width: 3,
      height: 2.5,
      doors: 1,
      windows: 1,
      includeCeiling: false,
      finish: 'matt', // 12 m²/L
      coats: 2,
      bufferPercent: 0,
    });

    // Gross wall = 2 * (4 + 3) * 2.5 = 35 m²
    expect(res.grossWallAreaM2).toBeCloseTo(35, 3);
    // Deductions = 1.89 + 1.44 = 3.33 m² -> net = 31.67 m²
    expect(res.netWallAreaM2).toBeCloseTo(31.67, 2);
    // 2 coats / 12 m²/L = 5.278 L
    expect(res.totalLitres).toBeCloseTo(5.278, 2);
  });

  it('includes ceiling area and supports single-wall & imperial feet modes', () => {
    const withCeiling = calculatePaint({
      ...DEFAULT_PAINT_INPUTS,
      length: 5,
      width: 4,
      height: 2.4,
      includeCeiling: true,
      doors: 0,
      windows: 0,
      coats: 2,
      bufferPercent: 10,
    });
    expect(withCeiling.ceilingAreaM2).toBe(20);
    expect(withCeiling.ceilingLitres).toBeGreaterThan(0);

    const wall = calculatePaint({
      ...DEFAULT_PAINT_INPUTS,
      mode: 'wall',
      length: 10,
      height: 8,
      unit: 'ft',
      doors: 0,
      windows: 0,
      coats: 1,
      bufferPercent: 0,
    });
    // 80 ft² ≈ 7.432 m²
    expect(wall.totalSurfaceAreaM2).toBeCloseTo(7.432, 2);
  });

  it('keeps buffered wall and ceiling quantities consistent for centimetre measurements', () => {
    const result = calculatePaint({
      ...DEFAULT_PAINT_INPUTS,
      mode: 'room',
      length: 400,
      width: 300,
      height: 250,
      unit: 'cm',
      includeCeiling: true,
      finish: 'custom',
      customCoverageM2PerL: 9,
      coats: 2,
      bufferPercent: 20,
    });

    // 35 m² of walls less one 1.89 m² door and one 1.44 m² window; ceiling is 12 m².
    expect(result.netWallAreaM2).toBeCloseTo(31.67, 6);
    expect(result.ceilingAreaM2).toBe(12);
    expect(result.wallLitres).toBeCloseTo(8.4453333, 6);
    expect(result.ceilingLitres).toBeCloseTo(3.2, 6);
    expect(result.totalLitres).toBeCloseTo(11.6453333, 6);
    expect(result.tinBreakdowns.find((tin) => tin.sizeLitres === 5)).toMatchObject({
      tinsNeeded: 3,
      totalLitresBought: 15,
      leftoverLitres: 3.35,
    });
  });

  it('recommends optimal standard tin combinations with minimal waste', () => {
    const rec = recommendOptimalTins(6.2);
    expect(rec.totalLitres).toBeGreaterThanOrEqual(6.2);
    expect(rec.totalLitres).toBeLessThanOrEqual(7);
    expect(rec.items.length).toBeGreaterThan(0);

    const rec5 = recommendOptimalTins(4.8);
    expect(rec5.items).toEqual([{ sizeLitres: 5, count: 1 }]);
    expect(rec5.leftoverLitres).toBeCloseTo(0.2, 2);
  });
});

describe('paint tin purchasing trade-offs', () => {
  it('accepts half a litre of additional paint when it replaces two tins', () => {
    // 4.5 L takes three tins (2.5 + 1 + 1); a single 5 L tin reduces handling.
    expect(recommendOptimalTins(4.4)).toEqual({
      items: [{ sizeLitres: 5, count: 1 }], totalLitres: 5, leftoverLitres: 0.6,
    });
  });

  it('keeps the lower purchase volume when a larger tin would save only one tin', () => {
    // 2 L takes two 1 L tins; a single 2.5 L tin saves only one container.
    expect(recommendOptimalTins(1.9)).toEqual({
      items: [{ sizeLitres: 1, count: 2 }], totalLitres: 2, leftoverLitres: 0.1,
    });
  });
});
