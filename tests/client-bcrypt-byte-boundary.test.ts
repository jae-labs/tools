// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { compareSync, getRounds } from 'bcryptjs';
import { expect, it, vi } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

it('warns about the UTF-8 bcrypt limit and exports the new hash after a cost change', async () => {
  openTool('#hash');
  const output = field('#tool-output');
  const exactly72Bytes = '€'.repeat(24);
  const longer = exactly72Bytes + 'x';
  const warning = 'bcrypt truncates inputs longer than 72 UTF-8 bytes';
  const clipboard = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
  const displayedHash = () => output.textContent?.match(/\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/)?.[0] ?? '';
  try {
    await expect.poll(displayedHash).not.toBe('');
    edit('#tool-primary-input', longer);
    edit('#hash-bcrypt-rounds', '4', 'change');
    await expect.poll(() => output.textContent).toContain(warning);
    expect(output.textContent).toContain('73 bytes entered');
    const first = displayedHash();
    expect(getRounds(first)).toBe(4);
    expect(compareSync(longer, first)).toBe(true);

    edit('#hash-bcrypt-rounds', '5', 'change');
    await expect.poll(displayedHash).toMatch(/^\$2[aby]\$05\$/);
    const changed = displayedHash();
    expect(compareSync(longer, changed)).toBe(true);
    field('#hash-bcrypt-copy').click();
    await expect.poll(() => clipboard.mock.calls).toEqual([[changed]]);

    edit('#tool-primary-input', exactly72Bytes);
    await expect.poll(() => output.textContent).not.toContain(warning);
    await expect.poll(displayedHash).toMatch(/^\$2[aby]\$05\$/);
    expect(compareSync(exactly72Bytes, displayedHash())).toBe(true);
  } finally {
    clipboard.mockRestore();
    field('#tool-picker-back').click();
  }
});
