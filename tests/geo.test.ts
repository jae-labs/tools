import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGeoLookup } from '../src/server/geo.ts';

const sampleIp = '198.51.100.27';

function providerStub() {
  const request = Object.assign(
    vi.fn<typeof fetch>().mockRejectedValue(new Error('Unconfigured fixture response')),
    { preconnect: vi.fn() },
  );
  return request;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('geolocation lookup', () => {
  it('uses the normalized cache key and fetches fresh data when the TTL expires', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(1000);
    const request = providerStub()
      .mockResolvedValueOnce(Response.json({
        success: true,
        city: 'First fixture',
        country_code: 'ZZ',
        timezone: { id: 'Etc/UTC' },
        connection: { asn: 64512, org: 'Example Network' },
        latitude: 0,
        longitude: 0,
      }))
      .mockResolvedValueOnce(Response.json({ success: true, city: 'New fixture' }));
    const lookup = createGeoLookup({ fetchImpl: request, ttlMs: 200 });

    const first = await lookup(`[::ffff:${sampleIp}]:443`);
    expect(first).toMatchObject({
      ip: sampleIp, family: 'IPv4', provider: 'ipwho.is', city: 'First fixture',
      countryCode: 'ZZ', timezone: 'Etc/UTC', asn: 'AS64512', isp: 'Example Network',
      latitude: 0, longitude: 0,
    });
    now.mockReturnValue(1199);
    expect(await lookup(sampleIp)).toEqual(first);
    expect(request).toHaveBeenCalledTimes(1);

    now.mockReturnValue(1200);
    expect(await lookup(sampleIp)).toMatchObject({ provider: 'ipwho.is', city: 'New fixture' });
    expect(request.mock.calls.map(([url]) => url)).toEqual([
      `https://ipwho.is/${sampleIp}`, `https://ipwho.is/${sampleIp}`,
    ]);
  });

  it('falls back after the first provider declines and normalizes the second result', async () => {
    const request = providerStub()
      .mockResolvedValueOnce(Response.json({ success: false }))
      .mockResolvedValueOnce(Response.json({
        city: 'Fallback fixture', country: 'ZZ', org: 'AS64512 Example Network', loc: '12.5,-4.25',
      }));
    const lookup = createGeoLookup({ fetchImpl: request });

    expect(await lookup(sampleIp)).toMatchObject({
      provider: 'ipinfo.io', city: 'Fallback fixture', countryCode: 'ZZ',
      asn: 'AS64512', org: 'Example Network', latitude: 12.5, longitude: -4.25,
    });
    expect(request.mock.calls.map(([url]) => url)).toEqual([
      `https://ipwho.is/${sampleIp}`, `https://ipinfo.io/${sampleIp}/json`,
    ]);
  });

  it('returns an unavailable result after both failures without caching the outage', async () => {
    const request = providerStub()
      .mockRejectedValueOnce(new Error('Provider unavailable'))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ success: true, city: 'Recovered fixture' }));
    const lookup = createGeoLookup({ fetchImpl: request });

    expect(await lookup(sampleIp)).toMatchObject({
      ip: sampleIp, localNetwork: false, provider: 'unavailable', city: null, latitude: null,
    });
    expect(await lookup(sampleIp)).toMatchObject({ provider: 'ipwho.is', city: 'Recovered fixture' });
    expect(request).toHaveBeenCalledTimes(3);
  });

  it('does not send invalid or loopback inputs to a provider', async () => {
    const request = providerStub();
    const lookup = createGeoLookup({ fetchImpl: request });

    expect(await lookup('not an ip')).toBeNull();
    expect(await lookup('::1')).toMatchObject({
      ip: '::1', family: 'IPv6', localNetwork: true, provider: 'local',
    });
    expect(request).not.toHaveBeenCalled();
  });
});
