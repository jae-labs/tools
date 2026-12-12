import fc from 'fast-check';
import { expect, it } from 'vitest';
import { convertDataFormat } from '../src/shared/dataconvert.ts';

const chunk = fc.array(fc.constantFrom('a', '"', ',', '\n', '\r\n', '\t', ' ', 'é', '😀'), { maxLength: 10 });
const multilineNote = fc.tuple(chunk, fc.constantFrom('\n', '\r\n'), chunk)
  .map(([before, newline, after]) => ['start:', ...before, newline, ...after, ':end'].join(''));

it('preserves rows and multiline text in JSON → CSV → JSON', () => {
  fc.assert(fc.property(fc.array(multilineNote, { minLength: 1, maxLength: 6 }), (notes) => {
    const rows = notes.map((note, index) => ({ id: 'item-' + index, note }));
    const csv = convertDataFormat(JSON.stringify(rows), 'json', 'csv');
    expect(JSON.parse(convertDataFormat(csv, 'csv', 'json'))).toEqual(rows);
  }), { seed: 0xc5c, numRuns: 120 });
});
