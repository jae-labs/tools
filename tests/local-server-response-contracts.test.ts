import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/server/app.ts';

const fixtureOrigin = 'http://tools.example.test';

function offlineApp() {
  const outboundFetch = vi.fn<typeof fetch>().mockRejectedValue(new Error('Unexpected outbound request'));
  const lookupGeo = vi.fn(async () => null);
  const serveStatic = vi.fn(async () => null);
  const app = createApp({ fetchImpl: outboundFetch, lookupGeo, serveStatic });
  const request = (pathname: string, init?: RequestInit) =>
    app.fetch(new Request(new URL(pathname, fixtureOrigin), init));

  return { request, outboundFetch, lookupGeo, serveStatic };
}

describe('local server response contracts', () => {
  it('distinguishes an unknown API route from a missing static file', async () => {
    const { request, outboundFetch, lookupGeo, serveStatic } = offlineApp();

    const api = await request('/api/not-a-tool');
    expect(api.status).toBe(404);
    expect(api.headers.get('content-type')).toContain('application/json');
    expect(api.headers.get('cache-control')).toBe('no-store');
    expect(api.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await api.json()).toEqual({ error: 'Unknown API endpoint: /api/not-a-tool' });
    expect(serveStatic).not.toHaveBeenCalled();

    const asset = await request('/missing.css');
    expect(asset.status).toBe(404);
    expect(asset.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await asset.text()).toBe('Not Found');
    expect(serveStatic).toHaveBeenCalledExactlyOnceWith('/missing.css', 'GET');
    expect(lookupGeo).not.toHaveBeenCalled();
    expect(outboundFetch).not.toHaveBeenCalled();
  });

  it('does not expose Snakey routes after the move to Games', async () => {
    const { request } = offlineApp();
    for (const path of ['/api/snake/status', '/api/snake/leaderboard']) {
      expect((await request(path)).status).toBe(404);
    }
  });

  it('rejects unsupported methods before serving static assets or local JSON', async () => {
    const { request, outboundFetch, lookupGeo, serveStatic } = offlineApp();
    const [staticResult, apiResult] = await Promise.all([
      request('/asset.css', { method: 'PUT' }),
      request('/api/not-a-tool', { method: 'POST' }),
    ]);

    expect(staticResult.status).toBe(405);
    expect(staticResult.headers.get('allow')).toBe('GET, HEAD');
    expect(await staticResult.text()).toBe('');
    expect(apiResult.status).toBe(405);
    expect(apiResult.headers.get('allow')).toBe('GET');
    expect(await apiResult.text()).toBe('');
    expect(serveStatic).not.toHaveBeenCalled();
    expect(lookupGeo).not.toHaveBeenCalled();
    expect(outboundFetch).not.toHaveBeenCalled();
  });

  it('returns an actionable error for blank MAC searches and formats the address alias locally', async () => {
    const { request, outboundFetch, lookupGeo } = offlineApp();

    const blank = await request('/api/mac?q=%20');
    expect(blank.status).toBe(400);
    expect(await blank.json()).toEqual({ error: 'Provide ?mac=..., ?vendor=..., ?bulk=..., or ?q=...' });

    const alias = await request('/api/mac?q=0000.0c12.3456');
    expect(alias.status).toBe(200);
    expect(await alias.json()).toMatchObject({
      found: true,
      prefix: '00000C',
      blockType: 'MA-L (24-bit)',
      formats: { bare: '00000C123456', colon: '00:00:0C:12:34:56' },
    });

    const vendor = await request('/api/mac?q=Xerox&limit=1');
    expect(vendor.status).toBe(200);
    const result = await vendor.json() as { results: Array<{ vendor: string }> };
    expect(result.results).toHaveLength(1);
    expect(result.results[0]?.vendor).toMatch(/Xerox/i);
    expect(lookupGeo).not.toHaveBeenCalled();
    expect(outboundFetch).not.toHaveBeenCalled();
  });

  it('keeps diagnostic headers but does not echo credential-header values', async () => {
    const { request, outboundFetch, lookupGeo } = offlineApp();
    const response = await request('/api/info', {
      headers: {
        Cookie: 'sample=fictional',
        'Set-Cookie': 'example=fixture',
        'X-Api-Key': 'inert-placeholder',
        'X-Trace-Note': 'expected diagnostic',
      },
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const text = await response.text();
    expect(JSON.parse(text)).toMatchObject({
      headers: {
        cookie: '[REDACTED]',
        'set-cookie': '[REDACTED]',
        'x-api-key': '[REDACTED]',
        'x-trace-note': 'expected diagnostic',
      },
    });
    for (const rawValue of ['sample=fictional', 'example=fixture', 'inert-placeholder']) {
      expect(text).not.toContain(rawValue);
    }
    expect(lookupGeo).toHaveBeenCalledTimes(1);
    expect(outboundFetch).not.toHaveBeenCalled();
  });
});
