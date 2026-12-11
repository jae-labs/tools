// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { createHash } from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();
afterEach(() => {
  openTool('#ascii');
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function password() {
  return field('#pw-display-text').textContent ?? '';
}

function syntheticEntropy() {
  let index = 0;
  vi.spyOn(crypto, 'getRandomValues').mockImplementation(<T extends ArrayBufferView | null>(buffer: T): T => {
    if (!(buffer instanceof Uint32Array)) throw new Error('Expected an integer entropy buffer');
    for (let i = 0; i < buffer.length; i++) buffer[i] = index++;
    return buffer;
  });
}

it('keeps text and UTF-8 byte count when changing checksum formats and copies the displayed digest', async () => {
  openTool('#hash');
  const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
  const output = field('#tool-output');
  const hex = '3fc3107239b14a25a70e185aea4390b34681176e754cf589ef3c90e51483334d';
  const base64 = 'P8MQcjmxSiWnDhha6kOQs0aBF251TPWJ7zyQ5RSDM00=';

  edit('#tool-primary-input', 'snow ☃');
  await expect.poll(() => output.textContent).toContain(hex);
  expect(output.textContent).toMatch(/Input:\s*8 B/);
  field('[data-hash-format="HEX"]').click();
  await expect.poll(() => output.textContent).toContain(hex.toUpperCase());
  field('[data-hash-format="base64"]').click();
  await expect.poll(() => output.textContent).toContain(base64);
  expect(field<HTMLTextAreaElement>('#tool-primary-input').value).toBe('snow ☃');
  field('[data-copy-hash="sha256"]').click();
  expect(writeText.mock.calls).toEqual([[base64]]);

  field('#hash-clear-text').click();
  expect(field<HTMLTextAreaElement>('#tool-primary-input').value).toBe('');
  expect(document.activeElement).toBe(field('#tool-primary-input'));
  await expect.poll(() => output.textContent).toContain('47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=');
  expect(output.textContent).not.toContain(base64);
});

it('applies random-password controls and preserves their settings while customizing a passphrase or a PIN', () => {
  syntheticEntropy();
  openTool('#password');
  expect(password()).toHaveLength(20);
  field('#pw-opt-numbers').click();
  field('#pw-opt-symbols').click();
  expect(password()).not.toMatch(/[0-9]/);
  expect(password()).toMatch(/[^A-Za-z]/);
  expect(field('#pw-opt-symbols').getAttribute('aria-checked')).toBe('true');
  edit('#pw-length-slider', '48');
  expect(field<HTMLInputElement>('#pw-length-num').value).toBe('48');
  expect(password()).toHaveLength(48);

  field('[data-pw-type="memorable"]').click();
  edit('#pw-length-num', '3');
  field('#pw-opt-capitalize').click();
  field('#pw-opt-inc-num').click();
  edit('#pw-opt-sep', 'period', 'change');
  expect(password()).toMatch(/^[A-Z][a-z]+\d?\.[A-Z][a-z]+\d?\.[A-Z][a-z]+\d?$/);
  expect(password().match(/\d/g)).toHaveLength(1);

  field('[data-pw-type="pin"]').click();
  expect(password()).toMatch(/^\d{6}$/);
  edit('#pw-length-num', '30');
  expect(password()).toMatch(/^\d{16}$/);
  field('#pw-length-num').dispatchEvent(new Event('blur'));
  expect(field<HTMLInputElement>('#pw-length-num').value).toBe('16');

  field('[data-pw-type="random"]').click();
  expect(password()).toHaveLength(48);
  expect(password()).not.toMatch(/[0-9]/);
  expect(password()).toMatch(/[^A-Za-z]/);
});

it('copies the refreshed output and resets the feedback after a clipboard failure', async () => {
  syntheticEntropy();
  openTool('#password');
  vi.useFakeTimers();
  const writeText = vi.spyOn(navigator.clipboard, 'writeText')
    .mockRejectedValueOnce(new Error('Clipboard unavailable'))
    .mockResolvedValueOnce(undefined);

  const first = password();
  field('#pw-refresh-btn').click();
  expect(password()).not.toBe(first);
  field('#pw-copy-btn').click();
  await vi.advanceTimersByTimeAsync(0);
  expect(field('#pw-copy-label').textContent).toBe('Copy failed');

  field('#pw-display-box').click();
  await vi.advanceTimersByTimeAsync(0);
  expect(writeText.mock.calls).toEqual([[password()], [password()]]);
  expect(field('#pw-copy-label').textContent).toBe('Copied!');
  await vi.advanceTimersByTimeAsync(1500);
  expect(field('#pw-copy-label').textContent).toBe('Copy password');
});

it('keeps the newest text digest and copies a coherent snapshot when an older calculation completes late', async () => {
  openTool('#hash');
  await expect.poll(() => field('[data-copy-hash="sha256"]').textContent).toBe('COPY');
  const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
  const oldInput = 'first synthetic note';
  const newestText = 'second synthetic note';
  const originalDigest = crypto.subtle.digest.bind(crypto.subtle);
  let releaseOld!: () => void;
  const oldDeferred = new Promise<void>((resolve) => { releaseOld = resolve; });
  let blockedOperations = 0;
  let completedOperations = 0;

  vi.spyOn(crypto.subtle, 'digest').mockImplementation(async (algorithm, bytes) => {
    if (new TextDecoder().decode(bytes) !== oldInput) return originalDigest(algorithm, bytes);
    blockedOperations++;
    await oldDeferred;
    const digest = await originalDigest(algorithm, bytes);
    completedOperations++;
    return digest;
  });

  try {
    edit('#tool-primary-input', oldInput);
    expect(blockedOperations).toBeGreaterThan(0);
    edit('#tool-primary-input', newestText);
    const sha256 = createHash('sha256').update(newestText).digest('hex');
    await expect.poll(() => field('#tool-output').textContent).toContain(sha256);

    releaseOld();
    await expect.poll(() => completedOperations).toBe(blockedOperations);
    expect(field('#tool-output').textContent).toContain(sha256);
    field('#hash-copy-all-btn').click();
    const copied = writeText.mock.lastCall?.[0] ?? '';
    expect(copied.split('\n').slice(0, 5)).toEqual(
      ['MD5', 'SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'].map((name) => {
        const digest = createHash(name.replace('-', '').toLowerCase()).update(newestText).digest('hex');
        return `${name}: ${digest}`;
      }),
    );
    expect(copied).not.toContain(oldInput);
    expect(copied).not.toContain(newestText);
  } finally {
    releaseOld();
  }
});
