import { describe, expect, it } from 'vitest';
import { buildAsciiArt } from '../src/shared/ascii.ts';
import {
  evaluateRegex,
  explainRegexTokens,
  generateRegexCode,
  normalizeRegexFlags,
  runRegexUnitTests,
} from '../src/shared/regex.ts';

describe('regex tester & explainer', () => {
  it('normalizes flags, finds all matches, capture groups, named groups, and replacement', () => {
    expect(normalizeRegexFlags('gigxm')).toBe('gim');

    const res = evaluateRegex(
      '(?<proto>https?)://(?<host>[a-z.]+)',
      'gi',
      'Visit https://example.test and http://example.org.',
      '$<proto>->$1:$<host>',
    );

    expect(res.matchCount).toBe(2);
    expect(res.truncated).toBe(false);
    expect(res.matches[0]?.value).toBe('https://example.test');
    expect(res.matches[0]?.groups).toEqual([
      { index: 1, name: 'proto', value: 'https' },
      { index: 2, name: 'host', value: 'example.test' },
    ]);
    expect(res.replaced).toBe('Visit https->https:example.test and http->http:example.org.');
  });

  it('caps the default match preview without truncating the replacement output', () => {
    const result = evaluateRegex('blue', 'g', 'blue '.repeat(501), 'green');

    expect(result.truncated).toBe(true);
    expect(result.matchCount).toBe(500);
    expect(result.matches).toHaveLength(500);
    expect(result.matches[0]).toMatchObject({ start: 0, end: 4, value: 'blue' });
    expect(result.matches[499]).toMatchObject({ start: 2495, end: 2499, value: 'blue' });
    expect(result.replaced).toBe('green '.repeat(501));
  });

  it('uses the same case, multiline, and global flags for highlights and replacements', () => {
    const input = 'Blue sky\nblue sea\nlight blue';
    const first = evaluateRegex('^blue', 'im', input, 'green');
    expect(first.matchCount).toBe(1);
    expect(first.truncated).toBe(false);
    expect(first.matches[0]?.value).toBe('Blue');
    expect(first.replaced).toBe('green sky\nblue sea\nlight blue');

    const all = evaluateRegex('^blue', 'gim', input, 'green', 1);
    expect(all.matches.map((match) => match.value)).toEqual(['Blue']);
    expect(all.truncated).toBe(true);
    expect(all.replaced).toBe('green sky\ngreen sea\nlight blue');
  });

  it('only marks the preview truncated when another match exists', () => {
    const result = evaluateRegex('blue', 'g', 'blue '.repeat(500));
    expect(result.matches).toHaveLength(500);
    expect(result.truncated).toBe(false);
  });

  it.each([
    ['g', [0, 1, 2, 3]],
    ['gu', [0, 2, 3]],
    ['gv', [0, 2, 3]],
  ] as const)('advances empty %s matches through the end of the input', (flags, offsets) => {
    const result = evaluateRegex('(?:)', flags, '𐐀a', '|', 5);
    expect(result.matches.map(({ start }) => start)).toEqual(offsets);
    expect(result.truncated).toBe(false);
  });

  it('reports invalid syntax', () => {
    expect(() => evaluateRegex('[unclosed', 'g', 'test')).toThrow(/Invalid RegExp/i);
  });

  it('explains anchors, classes, groups, quantifiers, escapes, and alternation', () => {
    const tokens = explainRegexTokens('^(?:\\d{1,3}\\.)+(?<last>[0-9]+)|end$');
    expect(tokens.some((t) => t.token === '^' && t.category === 'anchor')).toBe(true);
    expect(tokens.some((t) => t.token === '(?:' && t.category === 'group')).toBe(true);
    expect(tokens.some((t) => t.token === '\\d' && t.category === 'class')).toBe(true);
    expect(tokens.some((t) => t.token === '{1,3}' && t.category === 'quantifier')).toBe(true);
    expect(tokens.some((t) => t.token === '(?<last>' && t.description.includes('last'))).toBe(true);
    expect(tokens.some((t) => t.token === '|' && t.category === 'alternation')).toBe(true);
  });

  it('generates multi-language code snippets and reports mismatched expectations', () => {
    expect(generateRegexCode('javascript', '(?<id>\\d+)', 'gi')).toContain('matchAll');
    expect(generateRegexCode('python', '(?<id>\\d+)', 'gi')).toContain('(?P<id>');
    expect(generateRegexCode('go', '(?<id>\\d+)', 'i')).toContain('regexp.MustCompile');
    expect(generateRegexCode('rust', '\\d+', 'i')).toContain('Regex::new');
    expect(generateRegexCode('ripgrep', '\\d+', 'i')).toContain('rg -n --pcre2 -i');

    const results = runRegexUnitTests('^\\d{3}$', 'g', [
      { id: '1', input: '123', expect: 'should_match' },
      { id: '2', input: 'abc', expect: 'should_not_match' },
      { id: '3', input: '1234', expect: 'should_match' },
    ]);
    expect(results[0]?.passed).toBe(true);
    expect(results[1]?.passed).toBe(true);
    expect(results[2]?.passed).toBe(false);
  });
});

describe('ascii art builder', () => {
  it('builds block, shadow, banner, dot, and braille styles with optional frames & comments', () => {
    const block = buildAsciiArt('HI', { style: 'block' });
    expect(block.lines).toBe(5);
    expect(block.art).toContain('██');
    expect(block.columns).toBeGreaterThan(10);

    const framed = buildAsciiArt('OK', { style: 'banner', fillChar: '*', frame: 'double', commentPrefix: '//' });
    const lines = framed.art.split('\n');
    expect(lines[0]).toMatch(/^\/\/ ╔═+╗$/);
    expect(lines[lines.length - 1]).toMatch(/^\/\/ ╚═+╝$/);
    expect(framed.art).toContain('*');

    const braille = buildAsciiArt('AB', { style: 'braille' });
    expect(braille.lines).toBe(2);

    const shadow = buildAsciiArt('A', { style: 'shadow' });
    expect(shadow.art).toContain('░');
    expect(shadow.art).toContain('█');
  });
});

describe('ASCII art export', () => {
  it('wraps a framed glyph in a complete HTML comment', () => {
    const result = buildAsciiArt('!', { style: 'cyber', frame: 'single', commentPrefix: 'html' });
    const rows = ['<!--', '  ┌───┐', '  │ ▓ │', '  │ ▓ │', '  │ ▓ │', '  │   │', '  │ ▓ │', '  └───┘', '-->'];
    expect(result).toEqual({ art: rows.join('\n'), lines: 9, columns: 7, characterCount: 64 });
  });

  it('renders an unsupported Unicode code point as one fallback glyph', () => {
    const result = buildAsciiArt('🍐', { style: 'banner', fillChar: ' ' });
    expect(result).toEqual({ art: '###\n# #\n# #\n# #\n###', lines: 5, columns: 3, characterCount: 19 });
  });
});
