// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it } from 'vitest';
import { renderPropagationResults } from '../src/client/tools/propagation-results.ts';

type View = Parameters<typeof renderPropagationResults>[1];
type Row = View['summary']['scored'][number];

function fixture() {
  const panel = document.createElement('main');
  panel.innerHTML = '<div id="prop-stats"></div><div id="prop-progress"></div><div id="prop-rows"></div><div id="prop-consensus"></div>';
  const statCard: Parameters<typeof renderPropagationResults>[2] = (label, value, accent) => {
    const card = document.createElement('div');
    card.dataset.label = label;
    card.dataset.accent = accent;
    card.textContent = value;
    return card.outerHTML;
  };
  return {
    render: (view: View) => renderPropagationResults(panel, view, statCard),
    cards: () => Array.from(panel.querySelectorAll<HTMLElement>('#prop-stats > div'), (card) => [
      card.dataset.label, card.textContent, card.dataset.accent,
    ]),
    rows: () => Array.from(panel.querySelectorAll('#prop-rows > div')),
    progress: () => panel.querySelector('#prop-progress'),
    distribution: () => panel.querySelector('#prop-consensus'),
  };
}

const first: Row = {
  label: 'North <sample> & coast', provider: 'Provider A', countryCode: ' ie ',
  kind: 'prisma-region', status: 'ok', values: ['fruit & grain'], ttl: 30, latencyMs: 8,
};
const state: View = {
  currentQueryName: 'Sample & summary', currentType: 'TXT', totalCheckpoints: 10, inProgress: true,
  summary: {
    scored: [
      first,
      { ...first, label: 'South', countryCode: 'unknown', kind: 'global-resolver', ttl: null, latencyMs: 21 },
      { ...first, label: 'East', status: 'mismatch', values: ['other'] },
      { ...first, label: 'West', status: 'missing', values: [], ttl: null },
      { ...first, label: 'Central', status: 'error', values: [], error: 'Result <unavailable>', ttl: null },
    ],
    consensusValues: ['fruit & grain'],
    matchedCount: 2, mismatchCount: 1, missingCount: 1, errorCount: 1,
  },
};

it('preserves row order, status distinctions, escaped content and grouped answer counts', () => {
  const ui = fixture();
  ui.render(state);

  expect(ui.cards()).toEqual([
    ['CONSENSUS', 'fruit & grain', 'cyan'],
    ['PROPAGATED', '2 / 5 (40%)', 'yellow'],
    ['MISMATCH', '1', 'red'],
    ['NO RECORD / ERR', '2', 'red'],
    ['MAX RTT', '21 ms', 'white'],
  ]);
  expect(ui.progress()?.textContent).toContain('(5/10)');
  expect(ui.progress()?.textContent).toContain('50%');
  expect(ui.rows().map((row) => row.querySelector('.truncate > .truncate')?.textContent)).toEqual([
    'North <sample> & coast', 'South', 'East', 'West', 'Central',
  ]);
  expect(ui.rows().map((row) => row.querySelector('[title]')?.getAttribute('title'))).toEqual([
    'Matched', 'Matched', 'Different value vs consensus', 'No record returned', 'Lookup error',
  ]);
  expect(ui.rows()[0]?.textContent).toContain('🇮🇪');
  expect(ui.rows()[0]?.textContent).toContain('TTL 30s');
  expect(ui.rows()[0]?.querySelector('sample')).toBeNull();
  expect(ui.rows()[1]?.textContent).toContain('🌐');
  expect(ui.rows()[1]?.textContent).not.toContain('TTL');
  expect(ui.rows()[3]?.textContent).toContain('No TXT record');
  expect(ui.rows()[4]?.textContent).toContain('Result <unavailable>');

  const distribution = ui.distribution();
  expect(distribution?.querySelector('p')?.textContent).toBe('ANSWER DISTRIBUTION (Sample & summary · TXT)');
  const groups = Array.from(distribution?.querySelectorAll('div > div > div > span.break-all') ?? []);
  expect(groups.map((group) => group.textContent)).toEqual(['fruit & grain', 'other', 'No record', 'Error: Result <unavailable>']);
  expect(groups.map((group) => group.nextElementSibling?.textContent)).toEqual(['2/5 (40%)', '1/5 (20%)', '1/5 (20%)', '1/5 (20%)']);
});

it('clears stale rows and progress when the result changes to an empty, completed view', () => {
  const ui = fixture();
  ui.render(state);
  ui.render({
    ...state,
    totalCheckpoints: 0,
    inProgress: false,
    summary: { scored: [], consensusValues: [], matchedCount: 0, mismatchCount: 0, missingCount: 0, errorCount: 0 },
  });

  expect(ui.rows()).toEqual([]);
  expect(ui.progress()?.textContent).toBe('');
  expect(ui.distribution()?.textContent).toContain('Waiting for answers...');
  expect(ui.distribution()?.textContent).not.toContain('fruit & grain');
  expect(ui.cards()).toEqual([
    ['CONSENSUS', '--', 'cyan'],
    ['PROPAGATED', '0 / 0 (0%)', 'yellow'],
    ['MISMATCH', '0', 'white'],
    ['NO RECORD / ERR', '0', 'white'],
    ['MAX RTT', '--', 'white'],
  ]);
});
