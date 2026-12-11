import { describe, expect, it } from 'vitest';
import { detectRegionFromHost, getRegionDefinition, normalizeNodeUrl, resolveRegionNodes } from '../src/shared/regions.ts';

describe('region metadata', () => {
  it('normalizes HTTP origins and rejects unsupported or malformed URLs', () => {
    expect(normalizeNodeUrl(' https://example.test:8443/path/// ')).toBe('https://example.test:8443');
    expect(normalizeNodeUrl('http://example.test/')).toBe('http://example.test');
    expect(normalizeNodeUrl('ftp://example.test')).toBeNull();
    expect(normalizeNodeUrl('not a URL')).toBeNull();
    expect(normalizeNodeUrl('   ')).toBeNull();
  });

  it('uses explicit metadata first, maps known hosts, and otherwise returns local', () => {
    const nodes = resolveRegionNodes();
    const east = nodes.find(({ id }) => id === 'us-east-1');
    expect(east?.url).toMatch(/^https:\/\//);
    expect(detectRegionFromHost(new URL(east?.url ?? 'https://fallback.test').host.toUpperCase())).toBe('us-east-1');
    expect(detectRegionFromHost('example.test', 'eu-west-3')).toBe('eu-west-3');
    expect(detectRegionFromHost('node-ap-northeast-1.example.test')).toBe('ap-northeast-1');
    expect(detectRegionFromHost('example.test', 'invalid')).toBe('local');
    expect(detectRegionFromHost(undefined)).toBe('local');
    expect(getRegionDefinition('not-a-region')).toBeNull();
  });

  it('preserves the HTTPS endpoint behind an internal HTTP origin', () => {
    const original = resolveRegionNodes().find(({ id }) => id === 'eu-west-3');
    const result = resolveRegionNodes({ currentOrigin: 'http://worker.example.test/', currentRegion: 'eu-west-3' });
    expect(result.find(({ id }) => id === 'eu-west-3')).toMatchObject({ url: original?.url, isCurrentHost: true });
  });

  it('normalizes explicit overrides and marks a matching active host', () => {
    const result = resolveRegionNodes({ currentOrigin: 'https://override.example.test/page', overrides: { 'us-east-1': 'https://override.example.test/' } });
    expect(result.find(({ id }) => id === 'us-east-1')).toMatchObject({ url: 'https://override.example.test', isCurrentHost: true });
    expect(result.find(({ id }) => id === 'us-west-1')?.isCurrentHost).toBe(false);
  });
});
