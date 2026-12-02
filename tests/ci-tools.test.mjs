import assert from 'node:assert/strict';
import test from 'node:test';
import { checkDeployment, moduleAsset, regionalOrigin } from '../scripts/check-regional-deploy.mjs';
import { classifyClientJs, formatReport } from '../scripts/report-bundle-size.mjs';

const origin = 'https://test.fra.prisma.build';
const entry = '/assets/index-123.js';
const page = '<main id="tool-picker"></main><script type="module" src="' + entry + '"></script>';
const html = (str) => new Response(str, { headers: { 'content-type': 'text/html' } });

test('regional smoke verifies built index and its JS without following redirects', async () => {
  const calls = [];
  await checkDeployment(origin, entry, async (url, options) => {
    calls.push(url.href);
    assert.equal(options.redirect, 'error');
    assert.equal(options.cache, 'no-store');
    assert.ok(options.signal instanceof AbortSignal);
    if (url.pathname === '/') return html(page);
    return new Response('export {};', { headers: { 'content-type': 'text/javascript' } });
  });
  assert.deepEqual(calls, [origin + '/', origin + entry]);
});

test('regional smoke rejects stale HTML, foreign modules, and HTML asset fallbacks', async () => {
  await assert.rejects(checkDeployment(origin, '/assets/new.js', async () => html(page)), /different build/);
  assert.throws(() => moduleAsset(page.replace(entry, 'https://foreign.example/assets/index.js'), origin),
    /No same-origin/);
  await assert.rejects(checkDeployment(origin, entry, async () => html(page)), /did not return JavaScript/);
  await assert.rejects(checkDeployment(origin, entry, async () => html(page.replace('tool-picker', 'error'))),
    /marker is missing/);
  await assert.rejects(checkDeployment(origin, entry, async () => html(page + 'x'.repeat(256 * 1024))),
    /exceeds 256 KiB/);
  await assert.rejects(checkDeployment(origin, entry, async () => new Response('', { status: 503 })),
    /503/);
});

test('deployment directory requires a bare HTTPS Prisma origin', () => {
  assert.equal(regionalOrigin({ 'eu-central-1': origin }, 'eu-central-1'), origin);
  assert.throws(() => regionalOrigin({}, 'us-east-1'), /No Prisma endpoint/);
  assert.throws(() => regionalOrigin({ 'us-east-1': 'https://not-prisma.build/' }, 'us-east-1'),
    /Invalid Prisma origin/);
  assert.throws(() => regionalOrigin({ 'us-east-1': origin + '/not-root' }, 'us-east-1'),
    /Invalid Prisma origin/);
});

test('bundle graph includes static imports and HTML preloads, deduplicating shared lazy edges', () => {
  const manifest = {
    'index.html': { file: 'assets/index-123.js', imports: ['static'], dynamicImports: ['lazy1'] },
    static: { file: 'assets/static.js' },
    preloaded: { file: 'assets/preload.js', dynamicImports: ['lazy2'] },
    lazy1: { file: 'assets/lazy1.js', imports: ['static', 'lazyShared'], dynamicImports: ['lazy2'] },
    lazy2: { file: 'assets/lazy2.js', imports: ['lazyShared'], dynamicImports: ['lazy1'] },
    lazyShared: { file: 'assets/lazyShared.js' },
    orphan: { file: 'assets/other-entry.js' },
  };
  const assets = classifyClientJs(page + '<link href="/assets/preload.js" rel="modulepreload">', manifest);
  assert.deepEqual([...assets.eager].sort(), ['assets/index-123.js', 'assets/preload.js', 'assets/static.js']);
  assert.deepEqual([...assets.lazy].sort(), ['assets/lazy1.js', 'assets/lazy2.js', 'assets/lazyShared.js']);
  assert.throws(() => classifyClientJs(page, {}), /missing from the Vite manifest/);
});

test('bundle report labels missing baseline and does not invent a delta', () => {
  const current = { eager: 100, lazy: 80, serverRaw: 120, serverGzip: 60 };
  const base = { eager: 96, lazy: 90, serverRaw: 120, serverGzip: 60 };
  const withBase = formatReport(current, base, 'base-sha');
  assert.match(withBase, /Exact PR base: base-sha/);
  assert.match(withBase, /100 \| 96 \| \+4/);
  assert.match(withBase, /80 \| 90 \| -10/);
  const withoutBase = formatReport(current, null, 'base-sha', 'checkout failed');
  assert.match(withoutBase, /Baseline unavailable for base-sha: checkout failed/);
  assert.match(withoutBase, /100 \| — \| —/);
  assert.doesNotMatch(withoutBase, /\+4/);
});
