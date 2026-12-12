import { expect, it } from 'vitest';
import { sortJsonString } from '../src/shared/jsonsort.ts';

it('orders case variants deterministically while honoring the case-sensitive option', () => {
  const input = '{"beta":3,"zeta":1,"Beta":4,"alpha":2}';
  expect(sortJsonString(input, { indent: 0 }).formatted)
    .toBe('{"alpha":2,"Beta":4,"beta":3,"zeta":1}');
  expect(sortJsonString(input, { indent: 0, caseInsensitive: false }).formatted)
    .toBe('{"Beta":4,"alpha":2,"beta":3,"zeta":1}');
  expect(sortJsonString(input, { indent: 0, descending: true }).formatted)
    .toBe('{"zeta":1,"beta":3,"Beta":4,"alpha":2}');
});

it('preserves actual JSON types when sorting nested mixed arrays and reports UTF-8 bytes', () => {
  const input = '  {"rows":[{"z":1,"a":"Café"},null,7,["z","a"],"7",{"z":2,"a":"Béta"}]}\n';
  const expected = { rows: ['7', 7, ['a', 'z'], null, { a: 'Béta', z: 2 }, { a: 'Café', z: 1 }] };
  const formatted = JSON.stringify(expected, null, '\t');

  expect(sortJsonString(input, { sortArrays: true, indent: 'tab' })).toEqual({
    formatted,
    stats: {
      objectKeys: 5,
      arrayCount: 2,
      maxDepth: 3,
      inputBytes: Buffer.byteLength(input, 'utf8'),
      outputBytes: Buffer.byteLength(formatted, 'utf8'),
    },
  });
});

it('reports blank input separately from invalid JSON', () => {
  expect(() => sortJsonString(' \n\t')).toThrow('Paste JSON input to sort.');
});
