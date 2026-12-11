import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/server/app.ts';

const fetchImpl = Object.assign(
  vi.fn<typeof fetch>().mockRejectedValue(new Error('Unexpected external request')),
  { preconnect: vi.fn() },
);
const app = createApp({ fetchImpl });
const request = (path: string, init?: RequestInit) =>
  app.fetch(new Request(`http://localhost${path}`, init));

afterEach(() => {
  expect(fetchImpl).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

describe('offline calculator and transfer metadata routes', () => {
  it('preserves explicit epoch precision and uses the current second when omitted', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1700000000123);
    const explicit = await request('/api/epoch?ts=1000&unit=milliseconds');
    const fallback = await request('/api/epoch?ts=%20&unit=custom');

    expect(explicit.status).toBe(200);
    expect(await explicit.json()).toMatchObject({ iso8601: '1970-01-01T00:00:01.000Z' });
    expect(fallback.status).toBe(200);
    expect(await fallback.json()).toMatchObject({ iso8601: '2023-11-14T22:13:20.000Z' });
  });

  it('normalizes query inputs before calculating a joint-filing estimate', async () => {
    const response = await request(
      '/api/irishtax?salary=50000&employmentIncome=60000&bonus=1000&benefits=not-a-number'
      + '&age=17&partnerAge=100&filing=marriedJoint&partnerSalary=31000&partnerPaye=false&selfEmployed=true',
    );

    expect(response.status).toBe(200);
    const { inputs, result } = await response.json();
    expect(inputs).toMatchObject({
      employmentIncome: 50000,
      bonus: 1000,
      taxableBenefits: 0,
      age: 18,
      partnerAge: 99,
      filingStatus: 'marriedJoint',
      partnerEmploymentIncome: 31000,
      partnerPaye: false,
      selfEmployed: true,
    });
    expect(result.cashIncome).toBe(82000);
    expect(result.annualNetPay).toBeGreaterThan(0);
    expect(result.annualNetPay).toBeCloseTo(82000 - result.totalTax, 2);
  });

  it.each([
    ['512', 1024],
    ['5000.9', 5000],
    ['99999999', 64 * 1024 * 1024],
    ['invalid', 8 * 1024 * 1024],
  ])('returns the bounded download length for HEAD with bytes=%s', async (value, expected) => {
    const response = await request(`/api/download?bytes=${value}`, { method: 'HEAD' });
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Length')).toBe(String(expected));
    expect(response.headers.get('X-Payload-Bytes')).toBe(String(expected));
    expect(await response.text()).toBe('');
  });

  it('identifies the serving region and preserves the HTTPS origin in the node catalog', async () => {
    const host = 'mirror-eu-west-3.example.test';
    const headers = { host, 'x-forwarded-proto': 'https' };

    const local = await request('/api/node');
    expect(await local.json()).toMatchObject({ region: 'local', regionInfo: null });

    const metadata = await request('/api/node', { headers });
    expect(metadata.headers.get('X-Server-Region')).toBe('eu-west-3');
    expect(await metadata.json()).toMatchObject({
      region: 'eu-west-3', regionInfo: { id: 'eu-west-3' },
    });
    const listing = await request('/api/nodes', { headers });
    const catalog = await listing.json();
    expect(catalog.currentRegion).toBe('eu-west-3');
    expect(catalog.nodes.filter((node: { isCurrentHost: boolean }) => node.isCurrentHost))
      .toMatchObject([{ id: 'eu-west-3', url: `https://${host}` }]);
  });
});
