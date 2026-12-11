// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

it('keeps reversed date ranges equivalent and recalculates partial backward workdays', () => {
  openTool('#days');
  edit('#days-country', 'GB', 'change');
  expect(field<HTMLInputElement>('#days-hours').value).toBe('7.5');
  field('[data-days-mode="diff"]').click();
  edit('#days-diff-from', '2026-03-06');
  edit('#days-diff-to', '2026-03-10');
  edit('#days-custom', '2026-03-09');
  const output = field('#tool-output');
  expect(output.textContent).toContain('7.5 h @ 7.5h/d');
  expect(Array.from(field('#tool-output tbody tr').children, (cell) => cell.textContent))
    .toEqual(['2026-03-09', 'Monday', 'Custom Holiday']);

  field('#days-swap-dates').click();
  expect(field<HTMLInputElement>('#days-diff-from').value).toBe('2026-03-10');
  expect(field<HTMLInputElement>('#days-diff-to').value).toBe('2026-03-06');
  expect(output.textContent).toContain('7.5 h @ 7.5h/d');

  field('[data-days-mode="offset"]').click();
  edit('#days-start', '2026-03-10');
  edit('#days-dir', 'backward', 'change');
  edit('#days-unit', 'hours', 'change');
  edit('#tool-primary-input', '9');
  expect(output.textContent).toContain('2026-03-05 (Thursday)');
  expect(output.textContent).toContain('2 d (1.5h final)');
  expect(output.textContent).toContain('2 wknd · 1 hol');
});

it('drops stale XML output and diagnostics when a document is repaired or cleared', () => {
  openTool('#jsonsort');
  field('[data-merged-tab="xml"]').click();
  const output = field<HTMLTextAreaElement>('#xml-output');
  edit('#xml-indent', '0', 'change');
  edit('#xml-input', '<label>pear &amp; plum</label>');
  expect(output.value).toBe('{"label":"pear & plum"}');
  expect(field('#xml-status').textContent).toBe('VALID XML');

  edit('#xml-input', '<label>pear</wrong>');
  expect(output.value).toBe('');
  expect(field('#xml-status').textContent).toBe('INVALID XML');
  expect(field('#tool-output').textContent).toContain('Mismatched closing tag </wrong> (expected </label>).');

  edit('#xml-input', '<label>plum</label>');
  expect(output.value).toBe('{"label":"plum"}');
  expect(field('#tool-output').textContent).not.toContain('Mismatched closing tag');
  field('#xml-clear-btn').click();
  expect(output.value).toBe('');
  expect(field('#xml-status').textContent).toBe('EMPTY');
  expect(field('#tool-output').textContent).toBe('');
});
