import { describe, expect, it } from 'vitest';
import {
  calculateWorkdaysDiff,
  calculateWorkdaysOffset,
  formatIsoDateUtc,
  getEasterSundayUtc,
  getHolidaysForYear,
  parseIsoDateUtc,
} from '../src/shared/workdays.ts';

describe('working days & date calculator', () => {
  it('computes Easter Sunday and country holidays accurately', () => {
    expect(formatIsoDateUtc(getEasterSundayUtc(2026))).toBe('2026-04-05');

    const ie2026 = getHolidaysForYear(2026, 'IE');
    expect(ie2026.get('2026-03-17')).toBe("St. Patrick's Day");
    expect(ie2026.get('2026-04-06')).toBe('Easter Monday');

    const us2026 = getHolidaysForYear(2026, 'US');
    // July 4, 2026 falls on Saturday -> observed Friday July 3
    expect(us2026.get('2026-07-03')).toBe('Independence Day');
  });

  it('adds and subtracts days skipping weekends & holidays or counting calendar days', () => {
    // 2026-12-23 (Wed) + 3 IE working days: Dec 24 (1), skip Dec 25/26/27, Dec 28 (2), Dec 29 (3)
    const forward = calculateWorkdaysOffset({
      startDate: '2026-12-23',
      direction: 'forward',
      amount: 3,
      unit: 'days',
      countryCode: 'IE',
      skipWeekends: true,
      skipHolidays: true,
    });
    expect(forward.targetDate).toBe('2026-12-29');
    expect(forward.skippedHolidaysCount).toBe(2);
    expect(forward.skippedWeekends).toBe(2); // Sat Dec 26 (St. Stephen's) + Sun Dec 27

    // Backward 15 calendar days with weekends/holidays enabled
    const backwardCal = calculateWorkdaysOffset({
      startDate: '2026-11-19',
      direction: 'backward',
      amount: 15,
      unit: 'days',
      countryCode: 'NONE',
      skipWeekends: false,
      skipHolidays: false,
    });
    expect(backwardCal.targetDate).toBe('2026-11-04');
    expect(backwardCal.calendarDays).toBe(15);
  });

  it('converts work hours using country standard daily hours and custom overrides', () => {
    // France standard = 7h/day; 21 hours = 3 working days from Mon 2026-11-16 -> Thu 2026-11-19
    const fr = calculateWorkdaysOffset({
      startDate: '2026-11-16',
      direction: 'forward',
      amount: 21,
      unit: 'hours',
      countryCode: 'FR',
      skipWeekends: true,
      skipHolidays: true,
    });
    expect(fr.hoursPerDay).toBe(7);
    expect(fr.countedDays).toBe(3);
    expect(fr.partialFinalDayHours).toBeNull();
    expect(fr.targetDate).toBe('2026-11-19');

    // UK standard = 7.5h/day; 10 hours = 2 working days with 2.5h final day
    const uk = calculateWorkdaysOffset({
      startDate: '2026-11-16',
      direction: 'forward',
      amount: 10,
      unit: 'hours',
      countryCode: 'GB',
      skipWeekends: true,
      skipHolidays: false,
    });
    expect(uk.countedDays).toBe(2);
    expect(uk.partialFinalDayHours).toBe(2.5);
    expect(uk.targetDate).toBe('2026-11-18');
  });

  it.each([
    { amount: 22.8, hoursPerDay: undefined, days: 3, target: '2026-01-08', partial: null },
    { amount: 19.2, hoursPerDay: 6.4, days: 3, target: '2026-01-08', partial: null },
    { amount: 22.79, hoursPerDay: undefined, days: 3, target: '2026-01-08', partial: 7.59 },
    { amount: 22.81, hoursPerDay: undefined, days: 4, target: '2026-01-09', partial: 0.01 },
  ])('schedules $amount work hours without miscounting a decimal day boundary', ({
    amount, hoursPerDay, days, target, partial,
  }) => {
    const result = calculateWorkdaysOffset({
      startDate: '2026-01-05',
      direction: 'forward',
      amount,
      unit: 'hours',
      countryCode: 'AU',
      skipWeekends: true,
      skipHolidays: false,
      ...(hoursPerDay === undefined ? {} : { hoursPerDay }),
    });

    expect(result).toMatchObject({
      targetDate: target,
      countedDays: days,
      totalHours: amount,
      partialFinalDayHours: partial,
    });
  });

  it('calculates working days and total hours between two dates', () => {
    const diff = calculateWorkdaysDiff({
      startDate: '2026-03-13',
      endDate: '2026-03-20',
      countryCode: 'IE',
      skipWeekends: true,
      skipHolidays: true,
    });
    // Mar 14(Sat), 15(Sun), 16(Mon), 17(Tue St Patrick), 18(Wed), 19(Thu), 20(Fri) -> 4 working days
    expect(diff.calendarDays).toBe(7);
    expect(diff.weekendDays).toBe(2);
    expect(diff.holidaysCount).toBe(1);
    expect(diff.workingDays).toBe(4);
    expect(diff.totalWorkHours).toBe(32);
  });
});

describe('workday calendar edge cases', () => {
  it.each([
    [2026, 'DE', '2026-10-03', 'Tag der Deutschen Einheit'],
    [2026, 'BR', '2026-09-07', 'Independência do Brasil'],
    [2026, 'CA', '2026-07-01', 'Canada Day'],
    [2025, 'NL', '2025-04-26', 'Koningsdag'],
    [2026, 'ES', '2026-10-12', 'Fiesta Nacional de España'],
    [2026, 'AU', '2026-01-26', 'Australia Day'],
    [2026, 'JP', '2026-05-05', "Children's Day"],
    [2027, 'US', '2027-07-05', 'Independence Day'],
    [2026, 'GB', '2026-12-28', 'Boxing Day (Substitute Day)'],
  ] as const)('uses the %s %s calendar for %s', (year, country, date, holiday) => {
    expect(getHolidaysForYear(year, country).get(date)).toBe(holiday);
  });

  it('only includes custom holidays in the requested year', () => {
    expect([...getHolidaysForYear(2026, 'NONE', [' 2026-08-03 ', '2027-08-03', ' '])])
      .toEqual([['2026-08-03', 'Custom Holiday']]);
  });

  it('validates UTC dates and rejects bounds that would require excessive iteration', () => {
    expect(formatIsoDateUtc(parseIsoDateUtc('2028-02-29'))).toBe('2028-02-29');
    expect(() => parseIsoDateUtc('29/02/2028')).toThrow(/YYYY-MM-DD/);
    expect(() => parseIsoDateUtc('2026-02-29')).toThrow(/out of bounds/);
    const options = { startDate: '2026-01-01', countryCode: 'NONE', skipWeekends: false, skipHolidays: false } as const;
    expect(() => calculateWorkdaysOffset({ ...options, direction: 'forward', unit: 'days', amount: -1 })).toThrow(/positive/);
    expect(() => calculateWorkdaysOffset({ ...options, direction: 'forward', unit: 'days', amount: 50_001 })).toThrow(/50,000/);
    expect(() => calculateWorkdaysDiff({ ...options, endDate: '2200-01-01' })).toThrow(/50,000/);
  });

  it('handles reverse ranges and custom work hours without counting the starting day', () => {
    const result = calculateWorkdaysDiff({
      startDate: '2026-08-05', endDate: '2026-08-02', countryCode: 'NONE',
      skipWeekends: true, skipHolidays: true, customHolidayDates: ['2026-08-03'], hoursPerDay: 6.5,
    });
    expect(result).toMatchObject({ isInverted: true, startDate: '2026-08-02', endDate: '2026-08-05', workingDays: 2, totalWorkHours: 13 });
    expect(result.holidaysInRange).toEqual([{ date: '2026-08-03', name: 'Custom Holiday', weekday: 'Monday', wasWeekend: false }]);
  });
});
