import { appendFile, readFile } from 'node:fs/promises';
import { isAbsolute, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const SITE = 'https://bundle-report.invalid/';
const JS = /\.(?:m?js)$/;
const GZIP_LEVEL = 9;

function htmlRoots(html) {
  const paths = new Set();
  for (const [tag] of html.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
    const source = /^<script\b/i.test(tag) && /\s+type=["']module["']/i.test(tag)
      ? tag.match(/\s+src=["']([^"']+)["']/i)?.[1]
      : /^<link\b/i.test(tag) && /\s+rel=["']modulepreload["']/i.test(tag)
        ? tag.match(/\s+href=["']([^"']+)["']/i)?.[1]
        : null;
    if (!source) continue;
    const url = new URL(source, SITE);
    if (url.origin === new URL(SITE).origin && JS.test(url.pathname)) {
      paths.add(url.pathname.slice(1));
    }
  }
  return paths;
}

export function classifyClientJs(html, manifest) {
  const roots = htmlRoots(html);
  if (!roots.size) throw new Error('No Vite JavaScript entry in the built HTML');

  const keysByFile = new Map(Object.entries(manifest).map(([key, chunk]) => [chunk.file, key]));
  const eager = new Set();
  const deferred = new Set();
  function walk(key, files, visited, lazy) {
    if (visited.has(key)) return;
    if (!Object.hasOwn(manifest, key)) throw new Error('Vite manifest is missing an imported chunk');
    visited.add(key);
    const chunk = manifest[key];
    if (JS.test(chunk.file)) files.add(chunk.file);
    for (const child of chunk.imports ?? []) walk(child, files, visited, lazy);
    for (const child of chunk.dynamicImports ?? []) {
      if (lazy) walk(child, files, visited, true);
      else deferred.add(child);
    }
  }
  const visited = new Set();
  for (const file of roots) {
    const key = keysByFile.get(file);
    if (!key) throw new Error('Built HTML references JavaScript missing from the Vite manifest');
    walk(key, eager, visited, false);
  }
  const lazy = new Set();
  const lazyVisited = new Set();
  for (const key of deferred) walk(key, lazy, lazyVisited, true);
  for (const file of eager) lazy.delete(file);
  return { eager, lazy };
}

function gzipBytes(data) {
  return gzipSync(data, { level: GZIP_LEVEL }).byteLength;
}

function assetPath(client, file) {
  const path = resolve(client, file);
  if (isAbsolute(file) || !path.startsWith(client + sep)) throw new Error('Invalid Vite manifest path');
  return path;
}

export async function collectBundleSizes(dist) {
  const client = resolve(dist, 'client');
  const [html, rawManifest, server] = await Promise.all([
    readFile(resolve(client, 'index.html'), 'utf8'),
    readFile(resolve(client, '.vite/manifest.json'), 'utf8'),
    readFile(resolve(dist, 'server.mjs')),
  ]);
  const { eager, lazy } = classifyClientJs(html, JSON.parse(rawManifest));
  const gzipFiles = async (files) => {
    const lengths = await Promise.all([...files].map(async (file) =>
      gzipBytes(await readFile(assetPath(client, file)))));
    return lengths.reduce((sum, length) => sum + length, 0);
  };
  return {
    eager: await gzipFiles(eager),
    lazy: await gzipFiles(lazy),
    serverGzip: gzipBytes(server),
    serverRaw: server.byteLength,
  };
}

export function formatReport(current, baseline, baseSha, baselineUnavailable) {
  const metrics = [
    ['First-load Vite JS (gzip)', 'eager'],
    ['Lazy Vite JS total (gzip)', 'lazy'],
    ['Server bundle (gzip)', 'serverGzip'],
    ['Server bundle (raw)', 'serverRaw'],
  ];
  const lines = ['## Bundle sizes (report only)', ''];
  if (baseline) lines.push('Exact PR base: ' + baseSha + '.', '');
  else lines.push('Baseline unavailable' + (baseSha ? ' for ' + baseSha : '')
    + ': ' + baselineUnavailable + '. No size delta was calculated.', '');

  lines.push('| Metric | Current bytes | PR base bytes | Delta bytes |',
    '| --- | ---: | ---: | ---: |');
  for (const [label, key] of metrics) {
    const delta = baseline ? current[key] - baseline[key] : null;
    const formatted = delta === null ? '—' : (delta > 0 ? '+' : '') + delta;
    lines.push('| ' + [label, current[key], baseline ? baseline[key] : '—', formatted].join(' | ') + ' |');
  }
  lines.push('', 'Gzip is measured on each emitted file (level 9). Shared chunks count only once.', '');
  return lines.join('\n');
}

async function main() {
  const current = await collectBundleSizes(process.argv[2] ?? 'dist');
  const baseSha = /^[a-f0-9]{40}$/.test(process.env.BASE_SHA ?? '') ? process.env.BASE_SHA : null;
  let baseline = null;
  let unavailable = 'the exact PR base checkout or build did not complete';
  if (process.argv[3] && process.env.BASELINE_OUTCOME === 'success' && baseSha) {
    try {
      baseline = await collectBundleSizes(process.argv[3]);
    } catch (error) {
      console.warn('Could not measure the PR base build:', error.message);
      unavailable = 'the exact PR base build could not be measured';
    }
  }
  const report = formatReport(current, baseline, baseSha, unavailable);
  console.info(report);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, report + '\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
