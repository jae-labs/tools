// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import type { GeoInfo } from '../src/server/geo.ts';
import { field, openTool } from './support/offline-workspace.ts';

const v4 = '192.0.2.45';
const v6 = '2001:db8::45';
const family = vi.hoisted(() => ({ value: 'IPv4' as 'IPv4' | 'IPv6' }));
const mapSink = vi.hoisted(() => ({
  setView: vi.fn().mockReturnThis(),
  invalidateSize: vi.fn(),
  remove: vi.fn(),
  setLatLng: vi.fn(),
  bindPopup: vi.fn(),
}));

// Only static display results exist in this test. Never call the real resolver
// or create map layers that might load external tiles.
vi.mock('../src/client/lib/probe.ts', () => ({
  resolveDualStack: async (ip: string, version: string) => {
    if (version === 'IPv4' && ip === v4) return { ipv4: v4, ipv6: null };
    if (version === 'IPv6' && ip === v6) return { ipv4: null, ipv6: v6 };
    throw new Error('Unrecognized display fixture');
  },
}));
vi.mock('leaflet', () => ({
  default: {
    map: () => mapSink,
    tileLayer: () => ({ addTo: () => undefined }),
    marker: () => ({ addTo: () => mapSink }),
    divIcon: () => ({}),
  },
}));

const geoFixture: GeoInfo = {
  ip: v4, family: 'IPv4', localNetwork: false, provider: 'Test fixture',
  city: 'Example Town', region: null, country: 'Example Country', countryCode: 'XX',
  postal: null, timezone: 'Etc/UTC', isp: 'Example Carrier', org: 'Sample Org',
  asn: 'AS64512', latitude: 12.34567, longitude: 34.56789,
};
const expectedRequests: string[] = [];
const requests: string[] = [];
let infoUnavailable = false;

beforeAll(async () => {
  const app = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html');
  app.querySelectorAll('script, link, iframe').forEach((element) => element.remove());
  document.body.innerHTML = app.body.innerHTML;
  vi.stubGlobal('matchMedia', () => ({ matches: false }));

  const staticResponse = async (path: string) => {
    requests.push(path);
    if (path === '/api/me') return Response.json({ client: { ip: v4 }, geo: null });
    if (path !== '/api/info') throw new Error(`Unexpected offline request: ${path}`);
    if (infoUnavailable) return Response.json({ error: 'Information temporarily unavailable' }, { status: 503 });

    const version = family.value;
    const ip = version === 'IPv4' ? v4 : v6;
    return Response.json({
      client: { ip, family: version, source: 'Test fixture', forwardedChain: [], port: null },
      geo: version === 'IPv4'
        ? geoFixture
        : { ...geoFixture, ip: v6, family: version, localNetwork: true, latitude: null, longitude: null },
      headers: { 'x-synthetic-z': 'last', 'x-synthetic-a': 'from fixture only' },
      connection: { host: 'workspace.example.invalid', userAgent: 'Fixture browser', port: '', language: '' },
    });
  };
  expectedRequests.push('/api/me');
  vi.stubGlobal('fetch', staticResponse);
  vi.spyOn(window, 'fetch').mockImplementation(staticResponse as typeof fetch);
  await import('../src/client/main.ts');
});
afterEach(() => {
  field('#tool-picker-back').click();
  family.value = 'IPv4';
  infoUnavailable = false;
});
afterAll(() => {
  expect(requests).toEqual(expectedRequests);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

const details = () => field('#tool-output details');
const rows = (parent: Element) => Object.fromEntries(
  Array.from(parent.querySelectorAll('dt'), (key) => [key.textContent ?? '', key.nextElementSibling?.textContent]),
);

async function expectVisibleInfo() {
  await vi.waitFor(() => expect(document.querySelector('#myip-inspected-ip')).not.toBeNull());
}

it('shows static connection details, keeps raw headers collapsed, and copies only the displayed address', async () => {
  expectedRequests.push('/api/info');
  openTool('#myip');
  expect(field('#tool-output').textContent).toContain('Detecting dual-stack');
  await expectVisibleInfo();

  expect(field('#myip-inspected-ip').textContent).toBe(v4);
  expect(field('#myip-summary-isp').textContent).toBe('Example Carrier');
  expect(field('#myip-summary-location').textContent).toBe('Example Town, Example Country');
  expect(field('#myip-map-coords').textContent).toBe('12.3457, 34.5679');
  expect(field('#myip-map-empty').classList.contains('hidden')).toBe(true);
  expect(field<HTMLButtonElement>('#myip-map-v6').disabled).toBe(true);
  expect(rows(field('#myip-geo-table'))).toMatchObject({
    Protocol: 'IPv4', Country: 'Example Country (XX)', Postal: '--', ASN: 'AS64512',
  });
  const raw = details();
  expect(raw.hasAttribute('open')).toBe(false);
  expect(raw.querySelector('summary')?.textContent?.trim()).toBe('RAW REQUEST HEADERS (2)');
  raw.querySelector('summary')?.click();
  expect(Object.keys(rows(raw))).toEqual(['x-synthetic-a', 'x-synthetic-z']);
  expect(rows(raw)['x-synthetic-a']).toBe('from fixture only');

  // Reselecting the enabled version redraws the same result from the local data.
  field('#myip-map-v4').click();
  expect(mapSink.setView).toHaveBeenLastCalledWith([12.34567, 34.56789], 10, { animate: true });
  expect(mapSink.setLatLng).toHaveBeenLastCalledWith([12.34567, 34.56789]);

  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
  try {
    field('#myip-copy-v4').click();
    expect(copy).toHaveBeenCalledExactlyOnceWith(v4);
    await vi.waitFor(() => expect(field('#myip-copy-v4').textContent).toBe('COPIED'));
  } finally {
    copy.mockRestore();
  }
});

it('shows no map coordinates for a synthetic local IPv6 interface', async () => {
  family.value = 'IPv6';
  expectedRequests.push('/api/info');
  openTool('#myip');
  await expectVisibleInfo();

  expect(field('#myip-inspected-ip').textContent).toBe(v6);
  expect(field<HTMLButtonElement>('#myip-map-v4').disabled).toBe(true);
  expect(field<HTMLButtonElement>('#myip-map-v6').disabled).toBe(false);
  expect(document.querySelector('#myip-copy-v4')).toBeNull();
  expect(field('#myip-map-empty').classList.contains('hidden')).toBe(false);
  expect(field('#myip-map-empty-reason').textContent).toContain('no public geolocation coordinates');
  expect(field('#myip-map-coords').textContent).toBe('-- , --');

  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
  try {
    field('#myip-copy-v6').click();
    expect(copy).toHaveBeenCalledExactlyOnceWith(v6);
  } finally {
    copy.mockRestore();
  }
});

it('replaces stale information after a refresh fails, then lets the user retry', async () => {
  expectedRequests.push('/api/info', '/api/info', '/api/info');
  openTool('#myip');
  await expectVisibleInfo();

  mapSink.remove.mockClear();
  infoUnavailable = true;
  field('#myip-refresh-btn').click();
  await vi.waitFor(() => expect(field('#tool-output').textContent).toContain('Information temporarily unavailable'));
  expect(field('#tool-output').textContent).not.toContain('Example Carrier');
  expect(document.querySelector('#myip-copy-v4')).toBeNull();
  expect(mapSink.remove).toHaveBeenCalledTimes(1);

  infoUnavailable = false;
  field('#myip-refresh-btn').click();
  await expectVisibleInfo();
  expect(field('#myip-summary-isp').textContent).toBe('Example Carrier');
  expect(field('#tool-output').textContent).not.toContain('Information temporarily unavailable');
});
