// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it, vi } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

it('clears invalid JSON output, refuses to copy it, then copies the corrected result', () => {
  openTool('#jsonsort');
  const output = field<HTMLTextAreaElement>('#js-output');
  const status = field('#js-input-status');
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
  try {
    edit('#js-input', '{"z":3,"a":1}');
    expect(status.textContent).toBe('VALID JSON');
    expect(JSON.parse(output.value)).toEqual({ z: 3, a: 1 });

    edit('#js-input', '{"z":');
    expect(status.textContent).toBe('INVALID JSON');
    expect(field('#tool-output').textContent).toContain('[ERROR]');
    expect(output.value).toBe('');
    field('#js-use-sorted').click();
    expect(field<HTMLTextAreaElement>('#js-input').value).toBe('{"z":');
    field('#js-copy-btn').click();
    expect(copy).not.toHaveBeenCalled();

    edit('#js-input', '{"z":4,"a":2}');
    edit('#js-indent', 'tab', 'change');
    expect(status.textContent).toBe('VALID JSON');
    expect(field('#tool-output').textContent).not.toContain('[ERROR]');
    expect(output.value).toBe('{\n\t"a": 2,\n\t"z": 4\n}');
    field('#js-copy-btn').click();
    expect(copy).toHaveBeenCalledExactlyOnceWith(output.value);
  } finally {
    copy.mockRestore();
  }
});

it('recovers date parsing and duration output after invalid input', () => {
  openTool('#epoch');
  try {
    const output = field('#tool-output');
    const parse = field('#ep-str-btn');
    edit('#ep-str', 'not a date');
    parse.click();
    expect(output.textContent).toContain('Could not parse date string: "not a date"');
    expect(output.textContent).not.toContain('PARSED DATE · SECONDS');

    edit('#ep-str', '2000-01-02T03:04:05+02:00');
    parse.click();
    expect(output.textContent).toContain('PARSED DATE · SECONDS');
    expect(output.textContent).toContain('946775045');
    expect(output.textContent).toContain('2000-01-02T01:04:05.000Z');
    expect(output.textContent).not.toContain('[ERROR]');

    edit('#ep-dur-sec', '-1');
    expect(field('#ep-dur-out').textContent).toBe('Seconds must be zero or positive.');
    edit('#ep-dur-sec', '90061');
    expect(field('#ep-dur-out').textContent).toBe('1 day, 1 hour, 1 minute, 1 second');
  } finally {
    field('#tool-picker-back').click();
  }
});

it('resets custom regex flags when restoring a preset after a pattern error', () => {
  openTool('#regex');
  const input = field<HTMLInputElement>('#tool-primary-input');
  const highlighted = field('#rx-highlighted');
  const replacement = field('#rx-replaced');
  const output = field('#tool-output');

  edit('#tool-primary-input', 'pear');
  edit('#rx-test', 'one pear');
  edit('#rx-replace', 'plum');
  field('[data-rx-flag="i"]').click();
  expect(highlighted.querySelector('mark')?.textContent).toBe('pear');
  expect(replacement.textContent).toBe('one plum');

  edit('#tool-primary-input', '(');
  expect(output.textContent).toContain('[ERROR]');
  expect(highlighted.querySelector('mark')).toBeNull();
  expect(highlighted.textContent).toBe('one pear');
  expect(replacement.textContent).toBe('');

  const preset = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-rx-preset]'))
    .find((button) => button.textContent === 'SemVer');
  expect(preset).toBeDefined();
  preset!.click();
  edit('#rx-test', 'test v1.2.3-beta.1 then v4.5.6');
  expect(input.value).toContain('(?<major>');
  expect(Array.from(highlighted.querySelectorAll('mark'), (mark) => mark.textContent)).toEqual(['v1.2.3-beta.1', 'v4.5.6']);
  expect(replacement.textContent).toBe('test major=1 minor=2 patch=3 then major=4 minor=5 patch=6');
  expect(output.textContent).toMatch(/\bFLAGS\s+\/g\s/);
  expect(output.textContent).not.toContain('[ERROR]');
});
