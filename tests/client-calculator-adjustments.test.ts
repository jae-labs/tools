// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

it('keeps salary, annual/monthly breakdown and the selected chart segment in sync', () => {
  openTool('#irishtax');
  edit('#ie-salary-range', '60000');
  expect(field<HTMLInputElement>('#tool-primary-input').value).toBe('60000');
  expect(field('#ie-salary-range-val').textContent).toBe('€60,000');

  const mobileCashIncome = () => {
    const row = Array.from(document.querySelectorAll('#ie-permanent-output .sm\\:hidden > div'))
      .find((candidate) => candidate.firstElementChild?.textContent === 'Cash income');
    return row?.lastElementChild?.textContent;
  };
  expect(mobileCashIncome()).toBe('€60,000');
  field('[data-ie-period="monthly"]').click();
  expect(mobileCashIncome()).toBe('€5,000');
  edit('#ie-salary-range', '72000');
  expect(mobileCashIncome()).toBe('€6,000');

  const legendItem = field('[data-legend-idx="1"]');
  const label = legendItem.firstElementChild?.textContent;
  expect(label).toBeTruthy();
  legendItem.click();
  expect(field('#ie-donut-wrap').textContent).toContain(label);
  expect(mobileCashIncome()).toBe('€6,000');
  field('[data-ie-period="annual"]').click();
  expect(mobileCashIncome()).toBe('€72,000');
});

it('clears stale SLA budgets for invalid input and recovers with an exact tier preset', () => {
  openTool('#sla');
  const output = field('#tool-output');
  edit('#tool-primary-input', '101');
  expect(output.textContent).toContain('SLA percentage must be between 0 and 100.');
  expect(output.querySelector('tbody')).toBeNull();
  edit('#tool-primary-input', '');
  expect(output.textContent).toBe('');

  field('[data-sla-preset="99.5"]').click();
  expect(field<HTMLInputElement>('#tool-primary-input').value).toBe('99.5');
  const day = Array.from(output.querySelectorAll('tbody tr'))
    .find((row) => row.firstElementChild?.textContent?.startsWith('Daily'));
  expect(day?.children[1]?.textContent).toBe('7m 12s');
  expect(output.textContent).not.toContain('SLA percentage must be between');
});

it('rounds bag quantity up, keeps cost tied to quantity and removes a cleared price', () => {
  openTool('#soil');
  edit('#soil-beds', '1');
  edit('#soil-buffer', '0', 'change');
  field('[data-soil-preset="1.2,m,1.2,m,30,cm"]').click();
  expect(field('#soil-stats-output').textContent).toContain('432 L');

  const summary = field('#soil-custom-summary');
  edit('#soil-custom-bag', '50');
  edit('#soil-custom-price', '8.5');
  expect(summary.textContent).toContain('9 bags');
  expect(summary.textContent).toContain('€76.5');
  edit('#soil-custom-bag', '25');
  expect(summary.textContent).toContain('18 bags');
  expect(summary.textContent).toContain('€153');
  edit('#soil-custom-price', '');
  expect(summary.textContent).toContain('18 bags');
  expect(summary.textContent).not.toContain('€');
});
