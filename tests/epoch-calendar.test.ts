import { describe, expect, it } from 'vitest';
import { convertHumanPartsToEpoch } from '../src/shared/epoch.ts';

const leapDay = { year: 96, month: 2, day: 29, hour: 12, minute: 34, second: 56 };

describe('human calendar date conversion', () => {
  it.each(['utc', 'local'] as const)('rejects a nonexistent leap day in %s mode', (timezone) => {
    expect(() => convertHumanPartsToEpoch({ ...leapDay, year: 2025, timezone }, 0))
      .toThrow('Date components out of range.');
  });

  it('keeps an early leap year in the timestamp, readable UTC date, and day bounds', () => {
    const result = convertHumanPartsToEpoch({ ...leapDay, timezone: 'utc' }, 0);
    expect(result.iso8601).toBe('0096-02-29T12:34:56.000Z');
    expect(result.utcDateTime).toBe('0096-02-29 12:34:56 UTC');
    expect(new Date(result.dayStartSeconds * 1000).toISOString()).toBe('0096-02-29T00:00:00.000Z');
    expect(new Date(result.dayEndSeconds * 1000).toISOString()).toBe('0096-02-29T23:59:59.000Z');
  });

  it('preserves early years in local mode without assuming the runner timezone', () => {
    const result = convertHumanPartsToEpoch({ ...leapDay, timezone: 'local' }, 0);
    expect(result.epochMilliseconds).toBe(new Date('0096-02-29T12:34:56.000').getTime());
  });
});
