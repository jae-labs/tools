// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it, vi } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

it('round-trips form query data without losing repeated keys or a literal plus', () => {
  openTool('#url');
  const input = field<HTMLTextAreaElement>('#url-input');
  const result = field<HTMLTextAreaElement>('#url-output');
  const url = 'https://example.test/search?q=pear+plum&q=a%2Bb';
  edit('#url-input', url);
  expect(result.value).toBe('https%3A%2F%2Fexample.test%2Fsearch%3Fq%3Dpear%2Bplum%26q%3Da%252Bb');
  const rows = () => Array.from(document.querySelectorAll('#tool-output tbody tr'),
    (row) => Array.from(row.children, (cell) => cell.textContent));
  expect(rows()).toEqual([['q', 'pear plum'], ['q', 'a+b']]);

  field('#url-swap-btn').click();
  expect(input.value).toMatch(/^https%3A/);
  expect(result.value).toBe(url);
  expect(rows()).toEqual([['q', 'pear plum'], ['q', 'a+b']]);
  edit('#url-input', '%zz');
  expect(result.value).toBe('');
  expect(field('#tool-output').textContent).not.toContain('pear plum');
  expect(rows()).toEqual([]);
  field('#url-clear-btn').click();
  expect(input.value).toBe('');
  expect(field('#tool-output').textContent).toBe('');
});

it('previews the next cron runs in UTC and clears stale runs for an invalid schedule', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  try {
    vi.setSystemTime(new Date('2026-03-06T15:00:00Z'));
    openTool('#cron');
    const output = field('#tool-output');
    const times = () => Array.from(output.querySelectorAll('tbody tr td:nth-child(2)'), (cell) => cell.textContent);
    edit('#tool-primary-input', '@daily');
    expect(output.textContent).toContain('Expanded: 0 0 * * *');
    expect(times()).toHaveLength(10);
    expect(times().slice(0, 2)).toEqual(['2026-03-07 00:00:00 UTC', '2026-03-08 00:00:00 UTC']);

    field('[data-cron-ex="15 14 * * MON-FRI"]').click();
    expect(times().slice(0, 2)).toEqual(['2026-03-09 14:15:00 UTC', '2026-03-10 14:15:00 UTC']);

    edit('#tool-primary-input', '61 * * * *');
    expect(times()).toEqual([]);
    expect(output.textContent).toContain('out of range [0-59]');
    expect(output.textContent).not.toContain('2026-03-09');
  } finally {
    vi.useRealTimers();
  }
});
