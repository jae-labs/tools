import { describe, expect, it } from 'vitest';
import { computeLineDiff } from '../src/shared/diff.ts';

describe('text diff with an empty buffer', () => {
  it('only adds the first line when the original is empty', () => {
    expect(computeLineDiff('', 'hello')).toEqual({
      lines: [{ kind: 'add', text: 'hello', oldLine: null, newLine: 1 }],
      added: 1,
      removed: 0,
      unchanged: 0,
      identical: false,
    });
  });

  it('only removes the last line when the modified buffer becomes empty', () => {
    expect(computeLineDiff('hello', '')).toEqual({
      lines: [{ kind: 'remove', text: 'hello', oldLine: 1, newLine: null }],
      added: 0,
      removed: 1,
      unchanged: 0,
      identical: false,
    });
  });

  it('finds no lines in two identical empty buffers', () => {
    expect(computeLineDiff('', '')).toEqual({
      lines: [],
      added: 0,
      removed: 0,
      unchanged: 0,
      identical: true,
    });
  });

  it('preserves actual blank lines, whitespace-only contents, and CRLF line numbers', () => {
    const withBlankLine = computeLineDiff('', '\r\nhello');
    expect(withBlankLine.lines).toEqual([
      { kind: 'add', text: '', oldLine: null, newLine: 1 },
      { kind: 'add', text: 'hello', oldLine: null, newLine: 2 },
    ]);
    expect(computeLineDiff(' ', '').lines).toEqual([
      { kind: 'remove', text: ' ', oldLine: 1, newLine: null },
    ]);
    expect(computeLineDiff('hello\r\n', 'hello').lines).toEqual([
      { kind: 'equal', text: 'hello', oldLine: 1, newLine: 1 },
      { kind: 'remove', text: '', oldLine: 2, newLine: null },
    ]);
    expect(computeLineDiff('hello \r\n\r\nworld', 'hello\nworld', { ignoreWhitespace: true }).lines).toEqual([
      { kind: 'equal', text: 'hello', oldLine: 1, newLine: 1 },
      { kind: 'remove', text: '', oldLine: 2, newLine: null },
      { kind: 'equal', text: 'world', oldLine: 3, newLine: 2 },
    ]);
  });

  it('still rejects empty input in JSON mode', () => {
    expect(() => computeLineDiff('', '{"name":"example"}', { jsonMode: true })).toThrow('Paste JSON input to sort.');
  });
});
