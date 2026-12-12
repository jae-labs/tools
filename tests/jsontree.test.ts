import { describe, expect, it } from 'vitest';
import { analyzeJsonTree, formatJsonPath, searchJsonTree } from '../src/shared/jsontree.ts';

describe('JSON Browser helpers', () => {
  it('formats JSONPath segments for simple keys, indices, and special keys', () => {
    expect(formatJsonPath([])).toBe('$');
    expect(formatJsonPath(['services', 0, 'host'])).toBe('$.services[0].host');
    expect(formatJsonPath(['headers', 'content-type'])).toBe('$.headers["content-type"]');
  });

  it('analyzes nested JSON tree stats accurately', () => {
    const sample = {
      name: 'tools',
      regions: ['eu-central-1', 'us-east-1'],
      meta: { active: true, count: 2 },
    };
    const stats = analyzeJsonTree(sample);
    expect(stats.objects).toBe(2);
    expect(stats.arrays).toBe(1);
    expect(stats.primitives).toBe(5);
    expect(stats.totalNodes).toBe(8);
    expect(stats.maxDepth).toBe(2);
  });

  it('finds matching key/value paths and marks ancestor branches', () => {
    const sample = {
      service: {
        name: 'jae-tools',
        nodes: [{ region: 'eu-central-1', healthy: true }],
      },
      other: { flag: false },
    };
    const res = searchJsonTree(sample, 'eu-central');
    expect(res.matchedPaths.has('$.service.nodes[0].region')).toBe(true);
    expect(res.ancestorPaths.has('$')).toBe(true);
    expect(res.ancestorPaths.has('$.service')).toBe(true);
    expect(res.ancestorPaths.has('$.service.nodes')).toBe(true);
    expect(res.ancestorPaths.has('$.service.nodes[0]')).toBe(true);
    expect(res.ancestorPaths.has('$.other')).toBe(false);
  });
  it('finds matching object and array keys without treating their unmatched children as matches', () => {
    const sample = {
      display: {
        'Theme "dark"': { accent: 'blue' },
        themeColors: ['green', 'blue'],
      },
      ignored: { label: 'summer' },
    };

    const { matchedPaths, ancestorPaths } = searchJsonTree(sample, '  THEME  ');

    expect([...matchedPaths].sort()).toEqual(['$.display.themeColors', '$.display["Theme \\"dark\\""]']);
    expect([...ancestorPaths].sort()).toEqual(['$', '$.display']);
  });

  it('matches a null array value and clears all results for a blank query', () => {
    const sample = { values: [0, null, false] };

    const match = searchJsonTree(sample, 'NULL');
    expect([...match.matchedPaths]).toEqual(['$.values[1]']);
    expect([...match.ancestorPaths].sort()).toEqual(['$', '$.values']);

    const cleared = searchJsonTree(sample, '  ');
    expect([...cleared.matchedPaths]).toEqual([]);
    expect([...cleared.ancestorPaths]).toEqual([]);
  });
});
