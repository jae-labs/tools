import { describe, expect, it } from 'vitest';
import { computeLineDiff } from '../src/shared/diff.ts';

describe('text diff input handling', () => {
  it('preserves trailing blank lines and CRLF line numbering', () => {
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
