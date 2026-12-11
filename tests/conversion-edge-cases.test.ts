import { describe, expect, it } from 'vitest';
import {
  decodeBase64Utf8,
  decodeHtmlEntities,
  decodeUrlValue,
  encodeBase64Utf8,
  inspectUrlQuery,
} from '../src/shared/encoders.ts';
import { convertXmlToJson } from '../src/shared/xml2json.ts';

describe('XML conversion', () => {
  it('preserves CDATA and optional whitespace while decoding character references', () => {
    const input = '<?xml version="1.0"?><!-- notes --><entry ready="false"> &#65;&#x42; <![CDATA[&amp;]]> </entry>';
    const result = convertXmlToJson(input, {
      attributePrefix: 'attr:', parsePrimitives: true, trimText: false, indent: 0,
    });
    expect(result.json).toEqual({ entry: { 'attr:ready': false, '#text': ' AB &amp; ' } });
    expect(result.formatted).toBe('{"entry":{"attr:ready":false,"#text":" AB &amp; "}}');
    expect(result.stats).toEqual({
      elements: 1, attributes: 1, inputBytes: input.length, outputBytes: result.formatted.length,
    });
  });

  it('retains identifiers and unsafe integers as strings while coercing scalar values', () => {
    const result = convertXmlToJson(
      '<row><value>0012</value><value>9007199254740993</value><value>-2.5</value><value>null</value></row>',
      { parsePrimitives: true },
    );
    expect(result.json).toEqual({ row: { value: ['0012', '9007199254740993', -2.5, null] } });
  });

  it.each([
    ['before <entry />', 'Unexpected text outside XML root element.'],
    ['<entry /> after', 'Unexpected text outside XML root element.'],
    ['<!-- unfinished', 'Unclosed XML comment.'],
    ['<entry><![CDATA[unfinished', 'Unclosed CDATA section.'],
    ['<![CDATA[outside]]>', 'CDATA section outside root element.'],
    ['<?xml version="1.0"', 'Unclosed XML processing instruction.'],
    ['<entry', 'Malformed XML: missing closing'],
    ['<3entry />', 'Invalid XML element name'],
    ['<entry> unfinished', 'Unclosed XML tag <entry>.'],
    ['<!-- nothing to convert -->', 'No XML root element found.'],
  ])('reports malformed input %s', (input, message) => {
    expect(() => convertXmlToJson(input)).toThrow(message);
  });
});

describe('text codec edge cases', () => {
  it('keeps duplicate query values in order and decodes form spacing', () => {
    expect(inspectUrlQuery('?tag=one&tag=two+words&empty=')).toEqual({
      isFullUrl: false,
      params: [
        { key: 'tag', value: 'one' },
        { key: 'tag', value: 'two words' },
        { key: 'empty', value: '' },
      ],
    });
    expect(inspectUrlQuery('not a query')).toEqual({ isFullUrl: false, params: [] });
    expect(inspectUrlQuery('  ')).toEqual({ isFullUrl: false, params: [] });
  });

  it('preserves the fragment without treating its contents as query parameters', () => {
    expect(inspectUrlQuery('https://example.test/items?tag=one&tag=two#section?tag=ignored')).toEqual({
      isFullUrl: true,
      origin: 'https://example.test',
      pathname: '/items',
      hash: '#section?tag=ignored',
      params: [{ key: 'tag', value: 'one' }, { key: 'tag', value: 'two' }],
    });
  });

  it('preserves reserved separators when decoding a URI', () => {
    expect(decodeUrlValue('https://example.test/a%20b%2Fc', { mode: 'uri' }))
      .toBe('https://example.test/a b%2Fc');
    expect(() => decodeUrlValue('%')).toThrow('Malformed URL-encoded sequence');
  });

  it('handles UTF-8 input spanning multiple Base64 chunks and checks malformed input', () => {
    const text = 'Olá 👋'.repeat(6000);
    const encoded = encodeBase64Utf8(text, { urlSafe: true, stripPadding: true });
    expect(encoded).toBe(Buffer.from(text).toString('base64url'));
    expect(decodeBase64Utf8(encoded)).toEqual({ text, byteLength: Buffer.byteLength(text) });
    expect(decodeBase64Utf8(' ')).toEqual({ text: '', byteLength: 0 });
    expect(() => decodeBase64Utf8('a')).toThrow('Invalid Base64 string length');
    expect(() => decodeBase64Utf8('abc*')).toThrow('invalid Base64 characters');
  });

  it('decodes decimal and hexadecimal HTML entities and leaves unknown names intact', () => {
    expect(decodeHtmlEntities('&#65;&#x42; &AMP; &unknown;')).toBe('AB & &unknown;');
  });
});
