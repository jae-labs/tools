// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

it('keeps the picker inputs, contrast labels, and CSS export in sync', () => {
  openTool('#color');
  edit('#tool-primary-input', '#FFFFFF');
  expect(field('#color-contrast-white').textContent).toBe('Aa #FFF · 1:1 Fail');
  expect(field('#color-contrast-black').textContent).toBe('Aa #000 · 21:1 AAA');

  edit('#tool-primary-input', '#FF0000');
  edit('#color-hue-slider', '120');
  edit('#color-alpha-slider', '50');
  expect(field<HTMLInputElement>('#color-in-g').value).toBe('255');
  expect(field('#color-out-hex').textContent).toBe('#00FF0080');
  expect(field('#color-out-rgb').textContent).toBe('rgba(0, 255, 0, 0.5)');
  expect(field('#color-out-css').textContent?.split('\n')).toEqual([
    '--color-primary: rgba(0, 255, 0, 0.5);',
    'color: rgba(0, 255, 0, 0.5);',
    'background-color: rgba(0, 255, 0, 0.5);',
    'border-color: rgba(0, 255, 0, 0.5);',
  ]);

  edit('#tool-primary-input', 'not a color');
  expect(field('#color-out-rgb').textContent).toBe('rgba(0, 255, 0, 0.5)');
});

it('shows exact downtime budgets and then computes observed SLA for a custom period', () => {
  openTool('#sla');
  field('[data-sla-mode="compare"]').click();
  edit('#sla-compare-a', '100');
  edit('#sla-compare-b', '99');
  const daily = Array.from(document.querySelectorAll('#tool-output tbody tr'))
    .find((row) => row.firstElementChild?.textContent?.startsWith('Daily'));
  expect(Array.from(daily?.children ?? [], (cell) => cell.textContent)).toEqual([
    'Daily (24h)', '0s', '14m 24s', '14m 24s',
  ]);

  field('[data-sla-mode="reverse"]').click();
  edit('#sla-reverse-period', 'custom', 'change');
  expect(field('#sla-custom-days-wrap').classList.contains('hidden')).toBe(false);
  edit('#sla-custom-days', '1.5');
  edit('#sla-reverse-down', '216s');
  expect(field('#tool-output').textContent).toContain('99.83333%');
  const tier = Array.from(document.querySelectorAll('#tool-output tbody tr'))
    .find((row) => row.children[1]?.textContent?.startsWith('99.9% '));
  expect(tier?.firstElementChild?.textContent?.trim()).toBe('BREACH');
});
