import { describe, expect, it } from 'vitest';
import { convertXmlToJson } from '../src/shared/xml2json.ts';

describe('XML document conversion boundaries', () => {
  it('keeps declarations out of the result while preserving namespaced data and empty children', () => {
    const input = [
      '<?xml version="1.0"?>',
      '<!DOCTYPE inventory>',
      '<inventory xmlns:item="urn:inventory" label="é">',
      '<item:entry code="0012"/>',
      '<item:entry code="B"><notes/></item:entry>',
      '</inventory>',
    ].join('\n');
    const result = convertXmlToJson(input, { indent: 0, parsePrimitives: true });

    expect(result.json).toEqual({
      inventory: {
        '@xmlns:item': 'urn:inventory',
        '@label': 'é',
        'item:entry': [{ '@code': '0012' }, { '@code': 'B', notes: null }],
      },
    });
    expect(result.formatted).toBe(
      '{"inventory":{"@xmlns:item":"urn:inventory","@label":"é","item:entry":[{"@code":"0012"},{"@code":"B","notes":null}]}}',
    );
    expect(result.stats).toEqual({
      elements: 4,
      attributes: 4,
      inputBytes: Buffer.byteLength(input, 'utf8'),
      outputBytes: Buffer.byteLength(result.formatted, 'utf8'),
    });
  });

  it('attaches mixed text to its parent without overwriting child elements', () => {
    const result = convertXmlToJson('<message>Hello <em>café</em> &amp; goodbye<line/></message>');

    expect(result.json).toEqual({
      message: { em: 'café', line: null, '#text': 'Hello  & goodbye' },
    });
    expect(result.stats.elements).toBe(3);
  });

  it.each([
    [' \n\t ', 'Paste XML input to convert to JSON.'],
    ['<!DOCTYPE inventory', 'Unclosed XML declaration.'],
  ])('reports the relevant problem for %j', (input, message) => {
    expect(() => convertXmlToJson(input)).toThrow(message);
  });
});
