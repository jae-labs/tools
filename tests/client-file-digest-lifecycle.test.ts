// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it, vi } from 'vitest';
import { field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

function dropLocalFile(name: string, text: string) {
  const dataTransfer = new DataTransfer();
  dataTransfer.items.add(new File([text], name, { type: 'text/plain' }));
  const event = new Event('drop', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
  field('#hash-dropzone').dispatchEvent(event);
}

it('keeps the most recent completed file selection when its older digest resolves late', async () => {
  openTool('#hash');
  field('[data-hash-mode="file"]').click();
  const actualDigest = crypto.subtle.digest.bind(crypto.subtle);
  let firstDigestStarted = false;
  const gate = Promise.withResolvers<void>();
  const finished = Promise.withResolvers<void>();
  const digest = vi.spyOn(crypto.subtle, 'digest').mockImplementation(async (algorithm, bytes) => {
    if (algorithm !== 'SHA-256' || new TextDecoder().decode(bytes) !== 'abc') {
      return actualDigest(algorithm, bytes);
    }
    firstDigestStarted = true;
    await gate.promise;
    try {
      return await actualDigest(algorithm, bytes);
    } finally {
      finished.resolve();
    }
  });
  const clipboard = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
  try {
    dropLocalFile('first.txt', 'abc');
    await expect.poll(() => firstDigestStarted).toBe(true);
    dropLocalFile('latest.txt', 'hello');
    const output = field('#tool-output');
    const latestSha256 = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';
    const olderSha256 = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
    await expect.poll(() => output.textContent).toContain(latestSha256);
    expect(output.textContent).toContain('latest.txt');

    gate.resolve();
    await finished.promise;
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(output.textContent).toContain(latestSha256);
    expect(output.textContent).not.toContain(olderSha256);
    expect(output.textContent).not.toContain('first.txt');

    const copy = field('[data-copy-hash="sha256"]');
    clipboard.mockRejectedValueOnce(new Error('Clipboard unavailable'));
    copy.click();
    await expect.poll(() => copy.textContent).toBe('FAILED');
    copy.click();
    await expect.poll(() => copy.textContent).toBe('COPIED');
    expect(clipboard.mock.calls).toEqual([[latestSha256], [latestSha256]]);
  } finally {
    gate.resolve();
    clipboard.mockRestore();
    digest.mockRestore();
    field('#tool-picker-back').click();
  }
});
