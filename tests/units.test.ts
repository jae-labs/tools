import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  BANDWIDTH_UNITS,
  DATA_UNITS,
  convertUnits,
  estimateTransferSeconds,
  formatDuration,
} from '../src/shared/units.ts';

describe('unit converter', () => {
  it('converts SI and IEC data storage units accurately', () => {
    const rows = convertUnits(1, 'GiB', DATA_UNITS);
    const bytes = rows.find((r) => r.id === 'B');
    const mib = rows.find((r) => r.id === 'MiB');
    expect(bytes?.value).toBe(1073741824);
    expect(mib?.value).toBe(1024);
  });

  it('converts bandwidth units accurately', () => {
    const rows = convertUnits(100, 'Mbps', BANDWIDTH_UNITS);
    const mbs = rows.find((r) => r.id === 'MB/s');
    expect(mbs?.value).toBe(12.5);
  });

  it('estimates transfer time correctly', () => {
    // 1 GB (8e9 bits) at 100 Mbps (1e8 bits/s) = 80 seconds
    const secs = estimateTransferSeconds(1, 'GB', 100, 'Mbps');
    expect(secs).toBe(80);
    expect(formatDuration(80)).toBe('1m 20s');
    expect(formatDuration(3661)).toBe('1h 1m 1s');
  });

  it('keeps transfer time invariant across equivalent binary, decimal, and bit inputs', async () => {
    await fc.assert(fc.asyncProperty(
      fc.integer({ min: 0, max: 4096 }),
      fc.integer({ min: 1, max: 256 }),
      async (sizeMiB, speedMiBPerSecond) => {
        // IEC MiB and SI MB/Mb represent the same physical quantities here.
        const sizes = [
          [sizeMiB, 'MiB'],
          [sizeMiB * 1_048_576 / 1_000_000, 'MB'],
          [sizeMiB * 8_388_608 / 1_000_000, 'Mb'],
        ] as const;
        const speeds = [
          [speedMiBPerSecond, 'MiB/s'],
          [speedMiBPerSecond * 1_048_576 / 1_000_000, 'MB/s'],
          [speedMiBPerSecond * 8_388_608 / 1_000_000, 'Mbps'],
        ] as const;
        const expectedSeconds = sizeMiB / speedMiBPerSecond;

        for (const [size, sizeUnit] of sizes) {
          for (const [speed, speedUnit] of speeds) {
            expect(estimateTransferSeconds(size, sizeUnit, speed, speedUnit)).toBeCloseTo(expectedSeconds, 9);
          }
        }
      },
    ), { seed: 0x5eed, numRuns: 120 });
  });
});
