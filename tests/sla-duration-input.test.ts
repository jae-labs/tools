import { describe, expect, it } from 'vitest';
import { parseDurationString } from '../src/shared/sla.ts';

describe('SLA downtime duration input', () => {
  it.each([
    ['1h12m30s', 4_350],
  ])('parses the complete duration %s', (input, seconds) => {
    expect(parseDurationString(input)).toBe(seconds);
  });

  it.each(['1 hours or so', '1 hostname', '2 minutesx', '30 msabc'])(
    'rejects unrecognized suffixes in %s',
    (input) => expect(() => parseDurationString(input)).toThrow(/Could not parse duration/),
  );
});
