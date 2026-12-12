import { describe, expect, it } from 'vitest';
import { parseDurationString } from '../src/shared/sla.ts';

describe('SLA downtime duration input', () => {
  it.each([
    ['1 hour 12 minutes 30 seconds', 4_350],
    ['2 Days 1 hr 15 mins 2 secs 250ms', 177_302.25],
    ['1.25 hours', 4_500],
    ['1h12m30s', 4_350],
    ['2days1hour15minutes2seconds250ms', 177_302.25],
  ])('parses the complete duration %s', (input, seconds) => {
    expect(parseDurationString(input)).toBe(seconds);
  });

  it.each(['1 hours or so', '1 hostname', '2 minutesx', '30 msabc'])(
    'rejects unrecognized suffixes in %s',
    (input) => expect(() => parseDurationString(input)).toThrow(/Could not parse duration/),
  );
});
