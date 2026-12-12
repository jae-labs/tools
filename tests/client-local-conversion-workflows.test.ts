// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { createHmac } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

function submit(selector: string) {
  field(selector).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}

it('uses a timestamp preset and recovers from rejected input and date components', () => {
  openTool('#epoch');
  try {
    const output = field('#tool-output');
    const input = field<HTMLInputElement>('#tool-primary-input');
    field('#workspace-presets button[data-preset-val="0"]').click();
    expect(input.value).toBe('0');
    expect(document.activeElement).toBe(input);
    expect(output.textContent).toContain('1970-01-01T00:00:00.000Z');

    edit('#tool-primary-input', 'tomorrow');
    expect(output.textContent).toContain('Invalid numeric timestamp');
    expect(output.textContent).not.toContain('1970-01-01T00:00:00.000Z');
    edit('#tool-primary-input', '1234');
    edit('#epoch-precision', 'milliseconds', 'change');
    submit('#epoch-ts-form');
    expect(output.textContent).toContain('1970-01-01T00:00:01.234Z');

    for (const [component, value] of Object.entries({ yr: '300000', mo: '2', dy: '29', hr: '12', mn: '34', sc: '56' })) {
      edit('#ep-' + component, value);
    }
    submit('#epoch-human-form');
    expect(output.textContent).toContain('Date components out of range.');
    edit('#ep-yr', '2000');
    submit('#epoch-human-form');
    expect(output.textContent).toContain('2000-02-29T12:34:56.000Z');
    expect(output.textContent).not.toContain('Date components out of range.');
  } finally {
    field('#tool-picker-back').click();
  }
});

it('rejects a nonexistent leap day without rolling it into March', () => {
  openTool('#epoch');
  try {
    const output = field('#tool-output');
    for (const [component, value] of Object.entries({ yr: '2024', mo: '2', dy: '29', hr: '12', mn: '34', sc: '56' })) {
      edit('#ep-' + component, value);
    }
    submit('#epoch-human-form');
    expect(output.textContent).toContain('2024-02-29T12:34:56.000Z');

    edit('#ep-yr', '2025');
    submit('#epoch-human-form');
    expect(output.textContent).toContain('Date components out of range.');
    expect(output.textContent).not.toContain('2025-03-01T12:34:56.000Z');
    expect(output.textContent).not.toContain('2024-02-29T12:34:56.000Z');

    edit('#ep-dy', '28');
    submit('#epoch-human-form');
    expect(output.textContent).toContain('2025-02-28T12:34:56.000Z');
  } finally {
    field('#tool-picker-back').click();
  }
});

it('copies a local file checksum report with and without a checksum key', async () => {
  openTool('#hash');
  field('[data-hash-mode="file"]').click();
  const output = field('#tool-output');
  const bytes = new Uint8Array([0, 0x7f, 0x80, 0xff]);
  const key = 'synthetic checksum key';
  const transfer = new DataTransfer();
  transfer.items.add(new File([bytes], 'sample.bin'));
  const input = field<HTMLInputElement>('#hash-file-input');
  input.files = transfer.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
  const clipboard = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
  try {
    await expect.poll(() => output.textContent).toContain('sample.bin');
    const digest = createHmac('sha256', key).update(bytes).digest('hex');
    edit('#hash-hmac-key', key);
    await expect.poll(() => output.textContent).toContain(digest);
    field('#hash-copy-all-btn').click();
    await expect.poll(() => clipboard.mock.calls.length).toBe(1);
    expect(clipboard.mock.calls[0]?.[0]).toContain(digest);
    expect(clipboard.mock.calls[0]?.[0]).not.toContain(key);
    expect(clipboard.mock.calls[0]?.[0]).not.toContain('BCRYPT');

    edit('#hash-hmac-key', '');
    await expect.poll(() => output.textContent).not.toContain(digest);
    field('#hash-copy-all-btn').click();
    await expect.poll(() => clipboard.mock.calls.length).toBe(2);
    expect(clipboard.mock.calls[1]?.[0]).not.toContain(digest);
    expect(clipboard.mock.calls[1]?.[0]).toContain('SHA-256:');
  } finally {
    clipboard.mockRestore();
    field('#tool-picker-back').click();
  }
});
