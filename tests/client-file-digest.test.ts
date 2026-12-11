// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

it('hashes local file bytes in multiple formats and verifies only the matching digest', async () => {
  openTool('#hash');
  field('[data-hash-mode="file"]').click();
  const transfer = new DataTransfer();
  transfer.items.add(new File(['abc'], 'sample.txt', { type: 'text/plain' }));
  const input = field<HTMLInputElement>('#hash-file-input');
  input.files = transfer.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));

  const output = field('#tool-output');
  const hex = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
  await expect.poll(() => output.textContent).toContain(hex);
  expect(output.textContent).toContain('sample.txt');
  expect(output.textContent).toContain('3 B');
  edit('#hash-verify-input', hex.toUpperCase());
  expect(output.textContent).toContain('MATCH VERIFIED');
  expect(output.textContent?.replace(/\s+/g, ' ')).toContain('Matches SHA-256');

  edit('#hash-verify-input', '0'.repeat(64));
  expect(output.textContent).toContain('NO MATCH');
  expect(output.textContent).not.toContain('MATCH VERIFIED');
  field('[data-hash-format="base64"]').click();
  await expect.poll(() => output.textContent).toContain('ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=');
  expect(output.textContent).not.toContain(hex);
  field('#tool-picker-back').click();
});
