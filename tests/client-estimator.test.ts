// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

function cashIncomeRow() {
  const row = Array.from(document.querySelectorAll('#ie-permanent-output tbody tr'))
    .find((candidate) => candidate.firstElementChild?.textContent === 'Cash income');
  return Array.from(row?.children ?? [], (cell) => cell.textContent);
}

it('separates individual and household cash amounts and displays period-specific values', () => {
  openTool('#irishtax');
  edit('#tool-primary-input', '60000');
  expect(field<HTMLInputElement>('#ie-salary-range').value).toBe('60000');
  edit('#ie-bonus', '3000');
  expect(field('#ie-partner-fields').classList.contains('hidden')).toBe(true);
  expect(cashIncomeRow()).toEqual(['Cash income', '€63,000', '€5,250', '€1,212']);

  edit('#ie-filing', 'marriedJoint', 'change');
  edit('#ie-partner-salary', '32000');
  expect(field('#ie-partner-fields').classList.contains('hidden')).toBe(false);
  expect(cashIncomeRow()).toEqual(['Cash income', '€95,000', '€7,917', '€1,827']);
  expect(field('#ie-contract-cards').textContent).toContain('Household take-home / yr');

  edit('#ie-filing', 'marriedSeparate', 'change');
  expect(field('#ie-partner-fields').classList.contains('hidden')).toBe(true);
  expect(cashIncomeRow()).toEqual(['Cash income', '€63,000', '€5,250', '€1,212']);
  expect(field('#ie-contract-cards').textContent).not.toContain('Household take-home / yr');
});

it('copies annualized benefits into the locked contractor estimate and preserves custom values', () => {
  openTool('#irishtax');
  edit('#ie-c-rate', '500');
  edit('#ie-c-days', '180');
  expect(field('#ie-contract-cards').textContent?.match(/€90,000/g)).toHaveLength(2);
  edit('#ie-c-health', '1000');
  edit('#ie-c-pension', '4000');
  edit('#ie-benefits', '250');
  edit('#ie-pension', '500');

  field('#ie-match-pkg').click();
  const health = field<HTMLInputElement>('#ie-c-health');
  const pension = field<HTMLInputElement>('#ie-c-pension');
  expect([health.disabled, pension.disabled]).toEqual([true, true]);
  expect([health.value, pension.value]).toEqual(['3000', '6000']);
  edit('#ie-benefits', '350');
  expect(health.value).toBe('4200');

  field('#ie-match-pkg').click();
  expect([health.disabled, pension.disabled]).toEqual([false, false]);
  expect([health.value, pension.value]).toEqual(['1000', '4000']);
});
