import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const MARKER = 'id="tool-picker"';
const HTML_LIMIT = 256 * 1024;

export function moduleAsset(html, origin) {
  for (const [tag] of html.matchAll(/<script\b[^>]*>/gi)) {
    if (!/\s+type=["']module["']/i.test(tag)) continue;
    const src = tag.match(/\s+src=["']([^"']+)["']/i)?.[1];
    if (!src) continue;
    const url = new URL(src, origin);
    if (url.origin === new URL(origin).origin
      && !url.search && !url.hash && /^\/assets\/[^/]+\.(?:m?js)$/.test(url.pathname)) {
      return url;
    }
  }
  throw new Error('No same-origin Vite module in the HTML');
}

async function readHtml(response) {
  if (!response.body) throw new Error('HTML response is empty');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let html = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return html + decoder.decode();
      bytes += value.byteLength;
      if (bytes > HTML_LIMIT) throw new Error('HTML response exceeds 256 KiB');
      html += decoder.decode(value, { stream: true });
    }
  } finally {
    await reader.cancel();
  }
}

export function regionalOrigin(regions, region) {
  if (!Object.hasOwn(regions, region)) throw new Error('No Prisma endpoint for region ' + region);
  const url = new URL(regions[region]);
  if (url.href !== url.origin + '/' || url.protocol !== 'https:'
    || !url.hostname.endsWith('.prisma.build') || url.port) {
    throw new Error('Invalid Prisma origin for ' + region);
  }
  return url.origin;
}

export async function checkDeployment(origin, expectedPath, fetchImpl = fetch) {
  const request = (url) => fetchImpl(url, {
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(8_000),
  });
  const page = await request(new URL('/', origin));
  if (!page.ok || !/^text\/html\b/i.test(page.headers.get('content-type') ?? '')) {
    await page.body?.cancel();
    throw new Error('Homepage did not return HTML with a successful status (' + page.status + ')');
  }
  const html = await readHtml(page);
  if (!html.includes(MARKER)) throw new Error('Tools homepage marker is missing');
  const entry = moduleAsset(html, origin);
  if (entry.pathname !== expectedPath) throw new Error('Homepage still points to a different build');
  const asset = await request(entry);
  if (!asset.ok || !/^(?:text|application)\/(?:javascript|ecmascript)\b/i.test(asset.headers.get('content-type') ?? '') || !asset.body) {
    await asset.body?.cancel();
    throw new Error('Entry asset did not return JavaScript with a successful status (' + asset.status + ')');
  }

  const reader = asset.body.getReader();
  try {
    const { value } = await reader.read();
    if (!value?.byteLength) throw new Error('Entry asset response is empty');
  } finally {
    await reader.cancel();
  }
}

async function main(region) {
  // This checked-in mapping is populated by the actual regional deployments.
  const regions = JSON.parse(await readFile(new URL('../src/shared/deployed-nodes.json', import.meta.url), 'utf8'));
  const origin = regionalOrigin(regions, region);
  const builtHtml = await readFile(new URL('../dist/client/index.html', import.meta.url), 'utf8');
  const expectedPath = moduleAsset(builtHtml, origin).pathname;

  for (const [index, delay] of [0, 3_000, 5_000, 7_000, 9_000].entries()) {
    await sleep(delay);
    try {
      await checkDeployment(origin, expectedPath);
      console.info(region + ': homepage and entry JS healthy at ' + origin);
      return;
    } catch (error) {
      console.warn(region + ': attempt ' + (index + 1) + '/5: ' + error.message);
    }
  }
  throw new Error(region + ': regional deploy did not pass the smoke check');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main(process.argv[2]);
}
