import { describe, expect, it } from 'vitest';
import { buildAsciiArt } from '../src/shared/ascii.ts';

describe('ASCII text export', () => {
  it('normalizes Windows newlines and keeps an intentional blank paragraph', () => {
    const glyph = ['*', '*', '*', '', '*'];
    const expected = [...glyph, '', '', ...glyph];
    const art = expected.join('\n');
    expect(buildAsciiArt('!\r\n\r\n!', { style: 'banner', fillChar: '*' })).toEqual({
      art,
      lines: 12,
      columns: 1,
      characterCount: 19,
    });
  });

  it('pads different row widths inside a cyber frame before prefixing every line', () => {
    const lines = [
      '# //=======//',
      '# // @     //',
      '# // @     //',
      '# // @ @@@ //',
      '# //       //',
      '# // @     //',
      '# //=======//',
    ];
    expect(buildAsciiArt('!-', { style: 'banner', fillChar: '@', frame: 'cyber', commentPrefix: '#' })).toEqual({
      art: lines.join('\n'),
      lines: 7,
      columns: 13,
      characterCount: 97,
    });
  });

  it('packs partial rows into the expected Unicode braille dots', () => {
    // The top three pixels are left-column dots 1, 2 and 3. The last
    // pixel belongs to a second cell row and is only dot 1.
    expect(buildAsciiArt('!', { style: 'braille' })).toEqual({
      art: '⠇\n⠁',
      lines: 2,
      columns: 1,
      characterCount: 3,
    });
  });

  it('uses the wider dot glyph and preserves only inter-character spacing', () => {
    const rows = ['●     ●', '●     ●', '●     ●', '', '●     ●'];
    const art = rows.join('\n');
    expect(buildAsciiArt('!!', { style: 'dot', letterSpacing: 2 })).toEqual({
      art,
      lines: 5,
      columns: 7,
      characterCount: 32,
    });
  });
});
