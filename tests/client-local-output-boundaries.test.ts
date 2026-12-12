// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it, vi } from 'vitest';
import { hashSync } from 'bcryptjs';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

it('exports the visible ASCII preview as a text file with a final newline', async () => {
  openTool('#ascii');
  edit('#tool-primary-input', '!');
  edit('#ascii-style', 'braille', 'change');
  expect(field('#tool-output pre').textContent).toBe('⠇\n⠁');

  const url = 'blob:ascii-test';
  const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue(url);
  const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  const downloads: Array<{ name: string; href: string }> = [];
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    downloads.push({ name: this.download, href: this.href });
  });
  try {
    field('#ascii-dl-btn').click();
    expect(downloads).toEqual([{ name: 'ascii-art.txt', href: url }]);
    expect(revoke).toHaveBeenCalledWith(url);
    const blob = create.mock.calls[0]?.[0] as unknown as Blob;
    expect(blob.type).toBe('text/plain;charset=utf-8');
    expect(await blob.text()).toBe('⠇\n⠁\n');
  } finally {
    click.mockRestore();
    revoke.mockRestore();
    create.mockRestore();
  }
});

it('copies the current color channels in the chosen format after an edit', async () => {
  openTool('#color');
  edit('#tool-primary-input', '#0000ff');
  edit('#color-in-b', '0');
  edit('#color-in-r', '255');
  edit('#color-in-a', '50');

  const clipboard = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
  try {
    field('[data-copy-color="hex"]').click();
    field('[data-copy-color="rgb"]').click();
    field('[data-copy-color="hsl"]').click();
    field('[data-copy-color="css"]').click();
    await expect.poll(() => clipboard.mock.calls.length).toBe(4);
    expect(clipboard.mock.calls.slice(0, 3)).toEqual([
      ['#FF000080'],
      ['rgba(255, 0, 0, 0.5)'],
      ['hsla(0, 100%, 50%, 0.5)'],
    ]);
    expect(clipboard.mock.calls[3]?.[0]).toContain('--color-primary: rgba(255, 0, 0, 0.5);');
  } finally {
    clipboard.mockRestore();
  }
});

it('verifies a synthetic bcrypt digest locally and clears the result when comparison is removed', async () => {
  openTool('#hash');
  const output = field('#tool-output');
  const phrase = 'synthetic checksum sample';
  const verifyInput = '#hash-verify-input';
  const fixedSalt = '$2b$04$abcdefghijklmnopqrstuu';
  try {
    edit('#tool-primary-input', phrase);
    edit(verifyInput, hashSync(phrase, fixedSalt));
    await expect.poll(() => output.textContent).toContain('MATCH VERIFIED');
    expect(output.textContent).toContain('bcrypt (cost 4)');

    edit(verifyInput, hashSync('another synthetic checksum', fixedSalt));
    await expect.poll(() => output.textContent).toContain('NO MATCH');
    expect(output.textContent).not.toContain('MATCH VERIFIED');

    edit(verifyInput, '');
    expect(output.textContent).not.toContain('NO MATCH');
  } finally {
    field('#tool-picker-back').click();
  }
});
