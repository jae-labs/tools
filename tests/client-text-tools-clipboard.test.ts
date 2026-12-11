// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it, vi } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

it('copies the Base64 output for the selected mode and never copies a stale result after an error', () => {
  openTool('#base64');
  const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
  try {
    edit('#b64-input', 'do');
    expect(field('#b64-in-label').textContent).toBe('PLAIN TEXT (UTF-8)');
    expect(field('#b64-out-label').textContent).toBe('BASE64 OUTPUT');
    field('#b64-copy-btn').click();
    expect(writeText.mock.calls).toEqual([['ZG8=']]);

    edit('#b64-input', 'ZG8=');
    field('[data-b64-op="decode"]').click();
    expect(field('#b64-in-label').textContent).toBe('BASE64 INPUT');
    expect(field('#b64-out-label').textContent).toBe('DECODED TEXT (UTF-8)');
    field('#b64-copy-btn').click();
    expect(writeText.mock.calls).toEqual([['ZG8='], ['do']]);

    edit('#b64-input', 'A');
    expect(field('#tool-output').textContent).toContain('Invalid Base64 string length.');
    field('#b64-copy-btn').click();
    expect(writeText).toHaveBeenCalledTimes(2);
    field('#b64-clear-btn').click();
    expect(field('#tool-output').textContent).toBe('');
    expect(field<HTMLTextAreaElement>('#b64-input').value).toBe('');
    expect(field('#b64-out-label').textContent).toBe('DECODED TEXT (UTF-8)');
  } finally {
    writeText.mockRestore();
  }
});

it('filters regex reference tokens and inserts the chosen class at the selection before copying the replacement', () => {
  openTool('#regex');
  const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
  try {
    edit('#tool-primary-input', '^(X)$');
    edit('#rx-test', '7');
    edit('#rx-replace', 'item <$1>');
    field('[data-rx-panel="quickref"]').click();

    edit('#rx-qr-search', 'Digit (0-9)');
    expect(document.activeElement).toBe(field('#rx-qr-search'));
    const matches = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-rx-insert]'));
    expect(matches.map((button) => button.dataset.rxInsert)).toEqual(['\\d']);
    const pattern = field<HTMLInputElement>('#tool-primary-input');
    pattern.setSelectionRange(2, 3);
    matches[0]?.click();

    expect(pattern.value).toBe('^(\\d)$');
    expect(document.activeElement).toBe(pattern);
    expect(pattern.selectionStart).toBe(4);
    field('#rx-copy-sub').click();
    expect(writeText.mock.calls).toEqual([['item <7>']]);
  } finally {
    writeText.mockRestore();
  }
});
