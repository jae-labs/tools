import { execFileSync } from 'node:child_process';
import { expect, it } from 'vitest';

it('converts Local using the seasonal timezone offset and leaves UTC unchanged', () => {
  const epochModule = new URL('../src/shared/epoch.ts', import.meta.url).href;
  const output = execFileSync(process.execPath, ['--input-type=module', '--eval', `
    const { convertHumanPartsToEpoch } = await import(process.argv[1]);
    const convert = (month, timezone) => convertHumanPartsToEpoch({
      year: 2027, month, day: 15, hour: 12, minute: 5, second: 6, timezone,
    }, 0).iso8601;
    console.log(JSON.stringify([
      convert(1, 'local'), convert(7, 'local'), convert(7, 'utc'),
    ]));
  `, epochModule], {
    encoding: 'utf8',
    env: { ...process.env, TZ: 'Europe/Dublin' },
    timeout: 5000,
  });

  expect(JSON.parse(output)).toEqual([
    '2027-01-15T12:05:06.000Z',
    '2027-07-15T11:05:06.000Z',
    '2027-07-15T12:05:06.000Z',
  ]);
});
