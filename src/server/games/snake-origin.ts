import { resolveRegionNodes } from '../../shared/regions.ts';

const productionOrigins = new Set([
  'https://tools.justanother.engineer',
  ...resolveRegionNodes().flatMap(node => node.url ? [node.url] : []),
]);

export function isAllowedSnakeOrigin(origin: string | null, host: string | null): boolean {
  if (!origin || !host) return false;
  try {
    const parsed = new URL(origin);
    if (parsed.origin !== origin || (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')) return false;
    return parsed.host === host || productionOrigins.has(parsed.origin);
  } catch {
    return false;
  }
}
