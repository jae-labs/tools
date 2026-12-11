import { describe, expect, it } from 'vitest';
import { parseCronExpression } from '../src/shared/cron.ts';
import { evaluateRegex, explainRegexTokens, generateRegexCode } from '../src/shared/regex.ts';

describe('UTC schedule descriptions and execution', () => {
  const start = new Date('2027-01-01T00:00:00Z');

  it.each([
    ['* * * * *', 'Every minute.', ['00:01', '00:02']],
    ['15 * * * *', 'At minute 15 past every hour.', ['00:15', '01:15']],
    ['15 */4 * * *', 'At minute 15 past every 4 hours.', ['00:15', '04:15']],
  ] as const)('reports and executes %s', (expression, summary, times) => {
    const schedule = parseCronExpression(expression, 2, start);
    expect(schedule.summary).toBe(summary);
    expect(schedule.nextRuns).toEqual(times.map((time) => `2027-01-01T${time}:00.000Z`));
  });

  it('summarizes a long minute list without hiding the scheduled values', () => {
    const schedule = parseCronExpression('0,10,20,30,40,50 9 * * *', 2, start);

    expect(schedule.fields.minute).toMatchObject({
      values: [0, 10, 20, 30, 40, 50],
      description: 'at 6 minutes',
    });
    expect(schedule.nextRuns).toEqual([
      '2027-01-01T09:00:00.000Z',
      '2027-01-01T09:10:00.000Z',
    ]);
  });
});

describe('regular expression explanations and copyable examples', () => {
  it('distinguishes all four lookaround assertions from a capturing group', () => {
    const tokens = explainRegexTokens('(?<=pre)(?!old)(item)(?=s)(?<!end)');
    const openings = tokens.filter(({ category, token }) => category === 'group' && token !== ')');

    expect(openings.map(({ token, description }) => [token, description])).toEqual([
      ['(?<=', 'Positive lookbehind assertion'],
      ['(?!', 'Negative lookahead assertion'],
      ['(', 'Capturing group start'],
      ['(?=', 'Positive lookahead assertion'],
      ['(?<!', 'Negative lookbehind assertion'],
    ]);
  });

  it('keeps an escaped square bracket inside a negated class', () => {
    const tokens = explainRegexTokens(String.raw`[^\]]+.`);
    expect(tokens.map(({ token, category }) => [token, category])).toEqual([
      [String.raw`[^\]]`, 'class'],
      ['+', 'quantifier'],
      ['.', 'class'],
    ]);
    expect(tokens[0]?.description).toContain('NOT');
  });

  it('distinguishes literal curly braces from an open-ended lazy repeat', () => {
    const tokens = explainRegexTokens('x{word}y{2,}?');
    expect(tokens.filter(({ category }) => category === 'quantifier')).toEqual([
      { token: '{2,}?', category: 'quantifier', description: 'Matches preceding token 2 or more times (lazy)' },
    ]);
    expect(tokens.find(({ token }) => token === '{')).toMatchObject({ category: 'literal' });
  });

  it('keeps replacement strings quoted in generated examples', () => {
    const replacement = 'two "words"';
    expect(generateRegexCode('javascript', 'one', 'g', replacement))
      .toContain(`input.replace(regex, ${JSON.stringify(replacement)})`);
    expect(generateRegexCode('python', 'one', 'ims', replacement))
      .toContain('re.IGNORECASE | re.MULTILINE | re.DOTALL');
    expect(generateRegexCode('python', 'one', 'ims', replacement))
      .toContain(`pattern.sub(${JSON.stringify(replacement)}, text)`);
  });

  it('rejects a missing pattern with an actionable message', () => {
    expect(() => evaluateRegex('', 'g', 'sample')).toThrow('Enter a regular expression pattern.');
  });
});
