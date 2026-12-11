// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it, vi } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

it('keeps generated regex code and clipboard in sync when changing language, flags and replacement', () => {
  openTool('#regex');
  const clipboard = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
  try {
    edit('#tool-primary-input', '^(?<fruit>pear)/$');
    edit('#rx-test', 'PEAR/');
    edit('#rx-replace', 'fruit');
    field('[data-rx-flag="i"]').click();
    field('[data-rx-panel="codegen"]').click();
    const snippet = () => field('#tool-output pre').textContent ?? '';
    const [literal = '', flags = ''] = (snippet().split(';', 1)[0] ?? '').split('/$/');
    expect(literal).toBe('const regex = /^(?<fruit>pear)\\');
    expect([...flags].sort()).toEqual(['g', 'i', 'm']);
    expect(snippet()).toContain('input.replace(regex, "fruit")');

    field('[data-rx-lang="python"]').click();
    expect(snippet()).toContain('re.compile(r"^(?P<fruit>pear)/$", re.IGNORECASE | re.MULTILINE)');
    expect(snippet()).toContain('pattern.sub("fruit", text)');
    expect(snippet()).not.toContain('const regex');
    edit('#rx-replace', '');
    expect(snippet()).not.toContain('pattern.sub');
    expect(snippet()).toContain('pattern.finditer(text)');
    field('#rx-copy-code').click();
    expect(clipboard.mock.calls).toEqual([[snippet()]]);

    field('[data-rx-flag="i"]').click();
    expect(snippet()).toContain('re.compile(r"^(?P<fruit>pear)/$", re.MULTILINE)');
    expect(snippet()).not.toContain('IGNORECASE');
    field('[data-rx-lang="go"]').click();
    expect(snippet()).toContain('regexp.MustCompile(`(?m)^(?P<fruit>pear)/$`)');
    expect(snippet()).not.toContain('import re');
  } finally {
    clipboard.mockRestore();
  }
});
