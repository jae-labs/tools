// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { beforeAll, expect, it, vi } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

beforeAll(async () => {
  openTool('#jsonbrowser');
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
});

it('navigates a deeply nested tree and copies the selected value and path', async () => {
  const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
  try {
    edit('#jb-input', '{"recipes":[{"name":"Pear tart","done":false,"quantity":2,"note":null}],"extras":[]}');
    field('#jb-collapse-all').click();
    expect(field('[data-jb-toggle="$.recipes"]').getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector('[data-jb-select="$.recipes[0].name"]')).toBeNull();

    field('[data-jb-select="$.recipes"]').click();
    expect(field('#jb-selected-path').textContent).toBe('$.recipes');
    expect(field('[data-jb-toggle="$.recipes"]').getAttribute('aria-expanded')).toBe('true');
    field('[data-jb-toggle="$.recipes[0]"]').click();
    for (const [path, value] of [['done', 'false'], ['quantity', '2'], ['note', 'null']]) {
      expect(field(`[data-jb-select="$.recipes[0].${path}"]`).textContent?.trim()).toContain(value);
    }

    field('[data-jb-select="$.recipes[0].name"]').click();
    field('#jb-copy-path').click();
    field('#jb-copy-val').click();
    expect(writeText.mock.calls).toEqual([['$.recipes[0].name'], ['Pear tart']]);

    field('[data-jb-toggle="$.recipes"]').click();
    expect(document.querySelector('[data-jb-select="$.recipes[0].name"]')).toBeNull();
    field('#jb-expand-all').click();
    expect(field('[data-jb-select="$.recipes[0].name"]').textContent).toContain('Pear tart');
  } finally {
    writeText.mockRestore();
  }
});

it('formats and minifies without changing JSON values, then clears and restores focus', () => {
  const input = field<HTMLTextAreaElement>('#jb-input');
  const minified = '{"ingredients":["pear","plum"]}';
  edit('#jb-input', minified);
  field('#jb-format-btn').click();
  expect(input.value).toBe('{\n  "ingredients": [\n    "pear",\n    "plum"\n  ]\n}');
  expect(field('#jb-byte-count').textContent).toBe('49 B');
  field('#jb-minify-btn').click();
  expect(input.value).toBe(minified);
  expect(field('#jb-byte-count').textContent).toBe('31 B');

  edit('#jb-search', 'pear');
  field('#jb-toggle-input').click();
  expect(field('#jb-input-wrap').classList.contains('hidden')).toBe(true);
  field('#jb-clear-btn').click();
  expect(input.value).toBe('');
  expect(field<HTMLInputElement>('#jb-search').value).toBe('');
  expect(field('#jb-match-count').textContent).toBe('');
  expect(field('#tool-output').textContent).toContain('Enter or paste JSON to explore.');
  expect(field('#jb-input-wrap').classList.contains('hidden')).toBe(false);
  expect(document.activeElement).toBe(input);
});
