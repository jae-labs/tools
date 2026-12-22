import * as fc from 'fast-check';
import { expect, it } from 'vitest';
import { decodeBase64Utf8, encodeBase64Utf8 } from '../src/shared/encoders.ts';

const unicodeScalar = fc.oneof(
  fc.integer({ min: 0, max: 0x7f }),
  fc.integer({ min: 0x80, max: 0x7ff }),
  fc.integer({ min: 0x800, max: 0xd7ff }),
  fc.integer({ min: 0xe000, max: 0xffff }),
  fc.integer({ min: 0x10000, max: 0x10ffff }),
);

const utf8Text = fc.array(unicodeScalar, { maxLength: 48 })
  .map((points) => String.fromCodePoint(...points))
  // The decoder consumes an initial UTF-8 BOM; it is not part of this lossless contract.
  .filter((text) => !text.startsWith('\uFEFF'));

it('round-trips UTF-8 with reference Base64 bytes in all four encoding modes', async () => {
  await fc.assert(fc.asyncProperty(utf8Text, async (text) => {
    const bytes = Buffer.from(text, 'utf8');
    for (const urlSafe of [false, true]) {
      const unpadded = bytes.toString(urlSafe ? 'base64url' : 'base64').replace(/=+$/, '');
      const padding = '='.repeat((3 - bytes.length % 3) % 3);
      for (const stripPadding of [false, true]) {
        const expected = unpadded + (stripPadding ? '' : padding);
        const encoded = encodeBase64Utf8(text, { urlSafe, stripPadding });

        expect(encoded).toBe(expected);
        expect(decodeBase64Utf8(encoded)).toEqual({ text, byteLength: bytes.length });
      }
    }
  }), { seed: 0x5eed, numRuns: 120 });
});
