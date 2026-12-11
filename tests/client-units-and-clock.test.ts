// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it, vi } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

it('distinguishes bits from bytes in conversions and clears invalid transfer estimates', () => {
  openTool('#units');
  const resultFor = (label: string) => {
    const card = Array.from(field('#tool-output > div').children)
      .find((candidate) => candidate.firstElementChild?.firstElementChild?.textContent === label);
    return card?.lastElementChild?.textContent;
  };

  edit('#unit-value', '1');
  edit('#unit-from', 'MiB', 'change');
  expect(resultFor('KiB')).toBe('1,024');
  expect(resultFor('MB')).toBe('1.04858');

  edit('#unit-category', 'bandwidth', 'change');
  edit('#unit-from', 'Mbps', 'change');
  edit('#unit-value', '80');
  expect(resultFor('MB/s')).toBe('10');
  expect(resultFor('KiB')).toBeUndefined();

  edit('#eta-size', '100');
  edit('#eta-size-unit', 'MB', 'change');
  edit('#eta-speed', '80');
  const eta = field('#eta-result');
  expect(eta.textContent).toBe('10.00 s');
  edit('#eta-speed-unit', 'MB/s', 'change');
  expect(eta.textContent).toBe('1.25 s');
  edit('#eta-speed', '0');
  expect(eta.textContent).toBe('--');
});

it('freezes the epoch display while paused and converts the present time after a resume', () => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
  try {
    vi.setSystemTime(new Date('2026-03-06T15:00:00Z'));
    openTool('#epoch');
    const display = field('#epoch-live-sec');
    expect(display.textContent).toBe('1772809200');
    vi.advanceTimersByTime(1000);
    expect(display.textContent).toBe('1772809201');

    field('#epoch-pause-btn').click();
    vi.advanceTimersByTime(2000);
    expect(display.textContent).toBe('1772809201');
    expect(field('#epoch-pause-btn').textContent).toBe('RESUME');

    field('#epoch-pause-btn').click();
    vi.advanceTimersByTime(1000);
    expect(display.textContent).toBe('1772809204');
    edit('#epoch-precision', 'milliseconds', 'change');
    field('#epoch-use-now').click();
    expect(field<HTMLSelectElement>('#epoch-precision').value).toBe('auto');
    expect(field<HTMLInputElement>('#tool-primary-input').value).toBe('1772809204');
    expect(field('#tool-output').textContent).toContain('2026-03-06T15:00:04.000Z');
  } finally {
    field('#tool-picker-back').click();
    vi.useRealTimers();
  }
});
