import { describe, expect, it } from 'vitest';
import { decodeJwt, verifyJwtHmac } from '../src/shared/jwt.ts';

function encodeSegment(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function syntheticToken(header: unknown, payload: unknown): string {
  return [encodeSegment(header), encodeSegment(payload), 'fixture-signature'].join('.');
}

describe('JWT inspector boundaries', () => {
  const validHeader = encodeSegment({ alg: 'HS256' });
  const validPayload = encodeSegment({ sub: 'synthetic account' });

  it.each([
    [`${validHeader}.${validPayload}`, 'JWT must have exactly 3 dot-separated segments'],
    [`%.${validPayload}.fixture-signature`, 'Invalid Base64URL in JWT header'],
    [`${validHeader}.${Buffer.from('not JSON').toString('base64url')}.fixture-signature`, 'JWT payload is not valid JSON'],
    [syntheticToken({ alg: 'HS256' }, []), 'JWT payload must be a JSON object'],
  ])('reports which input segment failed: %s', (token, message) => {
    expect(() => decodeJwt(token)).toThrow(message);
  });

  it('changes the timing warnings at the exact not-before and expiry times', () => {
    const nbf = 1_767_225_600;
    const exp = nbf + 60;
    const token = syntheticToken({ alg: 'HS256' }, { nbf, exp });
    const before = decodeJwt(`  Bearer ${token}  `, nbf * 1000 - 1);
    expect(before.claims).toEqual({
      issuedAt: null,
      notBefore: '2026-01-01T00:00:00.000Z',
      expiresAt: '2026-01-01T00:01:00.000Z',
      isExpired: false,
      isNotYetValid: true,
      ttlSeconds: 61,
    });
    expect(decodeJwt(token, nbf * 1000).claims).toMatchObject({
      isExpired: false, isNotYetValid: false, ttlSeconds: 60,
    });
    expect(decodeJwt(token, exp * 1000 - 1).claims).toMatchObject({
      isExpired: false, ttlSeconds: 1,
    });
    expect(decodeJwt(token, exp * 1000).claims).toMatchObject({
      isExpired: true, isNotYetValid: false, ttlSeconds: 0,
    });
  });

  it('leaves claim status unknown when timestamp claims are not numeric', () => {
    const token = syntheticToken({}, { iat: null, nbf: false, exp: '1767225600' });
    expect(decodeJwt(token, 1_767_225_600_000)).toMatchObject({
      alg: 'unknown',
      typ: 'JWT',
      claims: {
        issuedAt: null, notBefore: null, expiresAt: null,
        isExpired: null, isNotYetValid: null, ttlSeconds: null,
      },
    });
  });

  it('distinguishes an unsupported verification method from a missing HMAC key', async () => {
    expect(await verifyJwtHmac(syntheticToken({ alg: 'RS256' }, {}), '')).toEqual({
      supported: false,
      valid: false,
      alg: 'RS256',
      message: 'Client-side HMAC verification supports HS256/HS384/HS512 (token uses RS256).',
    });
    expect(await verifyJwtHmac(syntheticToken({ alg: 'HS256' }, {}), '')).toEqual({
      supported: true,
      valid: false,
      alg: 'HS256',
      message: 'Enter a secret key to verify the HMAC signature.',
    });
  });
});
