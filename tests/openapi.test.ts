import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/server/app.ts';
import {
  API_ENDPOINTS,
  buildEndpointRequestPreview,
  buildOpenApiDocument,
} from '../src/shared/openapi.ts';

function extractServerPaths(): Set<string> {
  const source = readFileSync(resolve('src/server/app.ts'), 'utf8');
  const paths = new Set<string>();

  // Extract literal `/api/...` route matches from `pathname === '/api/...'`
  for (const match of source.matchAll(/pathname\s*===\s*'(\/api\/[^']+)'/g)) {
    paths.add(match[1]!);
  }

  // Extract webhook capture endpoint `/hook/<channel>`
  if (source.includes("pathname.startsWith('/hook/')")) {
    paths.add('/hook/{channel}');
  }

  // Extract webhook control actions `/api/hook/<channel>/<action>`
  if (source.includes("pathname.startsWith('/api/hook/')")) {
    for (const match of source.matchAll(/action\s*===\s*'([^']+)'/g)) {
      paths.add(`/api/hook/{channel}/${match[1]!}`);
    }
  }

  return paths;
}

describe('OpenAPI specification & route parity', () => {
  it('stays in exact 1:1 parity with routes served by src/server/app.ts', () => {
    const serverPaths = extractServerPaths();
    const specPaths = new Set(Object.keys(buildOpenApiDocument().paths as Record<string, unknown>));

    const undocumented = [...serverPaths].filter((p) => !specPaths.has(p)).sort();
    const stale = [...specPaths].filter((p) => !serverPaths.has(p)).sort();

    expect(undocumented).toEqual([]);
    expect(stale).toEqual([]);
  });

  it('has unique endpoint IDs across all documented endpoints', () => {
    const ids = API_ENDPOINTS.map((ep) => ep.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('serves OpenAPI 3.1.0 JSON at GET /api/openapi.json with dynamic origin and 405 on POST', async () => {
    const fetchImpl = Object.assign(
      vi.fn<typeof fetch>().mockRejectedValue(new Error('Unexpected external request')),
      { preconnect: vi.fn() },
    );
    const app = createApp({ fetchImpl });

    const res = await app.fetch(
      new Request('http://localhost/api/openapi.json', {
        headers: {
          host: 'tools.justanother.engineer',
          'x-forwarded-proto': 'https',
        },
      }),
    );

    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    const spec = (await res.json()) as {
      openapi: string;
      servers: Array<{ url: string }>;
      paths: Record<string, Record<string, unknown>>;
    };
    expect(spec.openapi).toBe('3.1.0');
    expect(spec.servers).toEqual([{ url: 'https://tools.justanother.engineer' }]);
    expect(spec.paths['/api/ping']).toHaveProperty('get');
    expect(spec.paths['/api/ping']).toHaveProperty('head');
    expect(spec.paths['/api/spf']).toHaveProperty('get');
    expect(spec.paths['/api/spf']).toHaveProperty('post');
    expect(spec.paths['/hook/{channel}']).toHaveProperty('post');

    const postRes = await app.fetch(
      new Request('http://localhost/api/openapi.json', { method: 'POST' }),
    );
    expect(postRes.status).toBe(405);
    expect(postRes.headers.get('Allow')).toBe('GET');
  });

  it('builds properly encoded request previews and curl commands for path, query, and POST body endpoints', () => {
    const dnsEp = API_ENDPOINTS.find((ep) => ep.id === 'get-dns')!;
    const dnsPreview = buildEndpointRequestPreview(
      dnsEp,
      { host: 'example.com', type: 'MX' },
      'https://tools.justanother.engineer',
    );
    expect(dnsPreview.method).toBe('GET');
    expect(dnsPreview.url).toBe('https://tools.justanother.engineer/api/dns?host=example.com&type=MX');
    expect(dnsPreview.curl).toBe(
      "curl -sS 'https://tools.justanother.engineer/api/dns?host=example.com&type=MX'",
    );

    const hookConfigEp = API_ENDPOINTS.find((ep) => ep.id === 'post-hook-config')!;
    const hookPreview = buildEndpointRequestPreview(
      hookConfigEp,
      { channel: 'my hook' },
      'https://tools.justanother.engineer/',
      '{"status":201,"body":"ok"}',
    );
    expect(hookPreview.method).toBe('POST');
    expect(hookPreview.path).toBe('/api/hook/my%20hook/config');
    expect(hookPreview.curl).toContain("-X POST -H 'Content-Type: application/json'");
    expect(hookPreview.curl).toContain("'https://tools.justanother.engineer/api/hook/my%20hook/config'");
  });
});
