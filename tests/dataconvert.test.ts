import { describe, expect, it } from 'vitest';
import { convertDataFormat } from '../src/shared/dataconvert.ts';

describe('convertDataFormat', () => {
  it('returns an empty result for whitespace and rejects malformed JSON', () => {
    expect(convertDataFormat(' \n ', 'yaml', 'json')).toBe('');
    expect(() => convertDataFormat('{invalid}', 'json', 'yaml')).toThrow(SyntaxError);
  });

  it('preserves typed scalars and nested lists from YAML', () => {
    const yaml = [
      '---',
      '# workbook',
      'title: "A\\nB"',
      "label: 'it''s ready'",
      'empty: ~',
      'enabled: false # note',
      'rate: 1.25e2',
      'inline: [one, true, null]',
      'flags: [1, false]',
      'entries:',
      '  - name: first',
      '    active: true',
      '  - name: second',
      '    options:',
      '      size: 2',
      'items:',
      '  - a',
      '  - b',
      'plain: ',
    ].join('\r\n');
    expect(JSON.parse(convertDataFormat(yaml, 'yaml', 'json'))).toEqual({
      title: 'A\nB', label: "it's ready", empty: null, enabled: false, rate: 125,
      inline: ['one', true, null], flags: [1, false],
      entries: [{ name: 'first', active: true }, { name: 'second', options: { size: 2 } }],
      items: ['a', 'b'], plain: null,
    });
    expect(JSON.parse(convertDataFormat('# no values', 'yaml', 'json'))).toEqual({});
    expect(JSON.parse(convertDataFormat('unexpected line\nkey: value', 'yaml', 'json'))).toEqual({ key: 'value' });
  });

  it('formats YAML collections and quotes strings that look like scalars', () => {
    const value = { 'display name': 'true', code: '123', empty: [], config: {}, entries: [{ name: 'A' }, null] };
    const yaml = convertDataFormat(JSON.stringify(value), 'json', 'yaml');
    expect(yaml).toContain('"display name": "true"');
    expect(yaml).toContain('code: "123"');
    expect(yaml).toContain('empty: []');
    expect(yaml).toContain('config: {}');
    expect(yaml).toContain('  - name: A\n  - null');
    expect(convertDataFormat('true', 'json', 'yaml')).toBe('true');
  });

  it('parses nested TOML sections, arrays, and quoted keys', () => {
    const toml = '# sample\r\n[service.http]\r\n"port" = 8080\r\nnames = ["one", "two"]\r\nempty = []\r\ninvalid line\r\n[service.flags]\r\nenabled = true';
    expect(JSON.parse(convertDataFormat(toml, 'toml', 'json'))).toEqual({
      service: { http: { port: 8080, names: ['one', 'two'], empty: [] }, flags: { enabled: true } },
    });
  });

  it('writes TOML sections and scalar or array roots', () => {
    expect(convertDataFormat('{"display name":"A","nested":{"blank":null,"flags":[true,2]}}', 'json', 'toml'))
      .toBe('"display name" = "A"\n\n[nested]\nblank = ""\nflags = [true, 2]');
    expect(convertDataFormat('[1,"two"]', 'json', 'toml')).toBe('value = [1, "two"]');
    expect(convertDataFormat('[{"name":"A"}]', 'json', 'toml')).toBe('value = [{"name":"A"}]');
  });

  it('round-trips CSV quotes, preserves missing cells, and uses all row keys', () => {
    const csv = convertDataFormat(JSON.stringify([{ name: 'A, B', note: 'He said "hi"' }, { name: 'C', active: true }]), 'json', 'csv');
    expect(csv).toBe('name,note,active\n"A, B","He said ""hi""",\nC,,true');
    expect(JSON.parse(convertDataFormat(csv, 'csv', 'json'))).toEqual([
      { name: 'A, B', note: 'He said "hi"', active: null },
      { name: 'C', note: null, active: true },
    ]);
    expect(JSON.parse(convertDataFormat(',count\r\nlabel,2', 'csv', 'json'))).toEqual([{ col_1: 'label', count: 2 }]);
    expect(convertDataFormat('[]', 'json', 'csv')).toBe('');
    expect(convertDataFormat('[1,2]', 'json', 'csv')).toBe('value\n1\n2');
  });

  it('writes escaped XML text, repeats array tags, and decodes XML input', () => {
    const xml = convertDataFormat(JSON.stringify({ root: { '3 labels': ['A & B', '<C>'], empty: null } }), 'json', 'xml');
    expect(xml).toContain('<item_3_labels>A &amp; B</item_3_labels>');
    expect(xml).toContain('<item_3_labels>&lt;C&gt;</item_3_labels>');
    expect(xml).toContain('<empty/>');
    expect(convertDataFormat('{"one":1,"two":2}', 'json', 'xml')).toContain('<root>\n  <one>1</one>\n  <two>2</two>\n</root>');
    expect(JSON.parse(convertDataFormat('<root><label>A</label></root>', 'xml', 'json'))).toEqual({ root: { label: 'A' } });
  });

  it('keeps nested objects attached to their own YAML list item', () => {
    const yaml = [
      'bookings:',
      '  - contact:',
      '      name: Ana',
      '    preferences:',
      '      window: true',
      '    confirmed: true',
      '  - contact:',
      '      name: Bea',
      '    preferences:',
      '      window: false',
      '    confirmed: false',
      'defaults: {"currency":"EUR"}',
    ].join('\n');

    expect(JSON.parse(convertDataFormat(yaml, 'yaml', 'json'))).toEqual({
      bookings: [
        { contact: { name: 'Ana' }, preferences: { window: true }, confirmed: true },
        { contact: { name: 'Bea' }, preferences: { window: false }, confirmed: false },
      ],
      defaults: { currency: 'EUR' },
    });
  });

  it('round-trips separate TOML branches with the same leaf names', () => {
    const value = {
      weekday: { breakfast: { menu: 'fruit', open: true } },
      weekend: { breakfast: { menu: 'oats', open: false } },
    };
    const toml = convertDataFormat(JSON.stringify(value), 'json', 'toml');
    expect(toml).toContain('[weekday.breakfast]');
    expect(toml).toContain('[weekend.breakfast]');
    expect(JSON.parse(convertDataFormat(toml, 'toml', 'json'))).toEqual(value);
  });

  it('exports one record with structured cells and imports truly omitted trailing cells', () => {
    const value = { name: 'Ana', preferences: { window: true } };
    expect(convertDataFormat(JSON.stringify(value), 'json', 'csv'))
      .toBe('name,preferences\nAna,"{""window"":true}"');
    expect(JSON.parse(convertDataFormat('name,preferences,confirmed\nAna\nBea,aisle,true', 'csv', 'json')))
      .toEqual([
        { name: 'Ana', preferences: null, confirmed: null },
        { name: 'Bea', preferences: 'aisle', confirmed: true },
      ]);
  });

});
