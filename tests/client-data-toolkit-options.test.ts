// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it, vi } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

it('preserves array order until sorting is enabled and sorts mixed values after sorting their object keys', () => {
  openTool('#jsonsort');
  edit('#js-input', '{"recipes":[{"z":2,"name":"plum"},null,"pear",{"z":1,"name":"apple"}]}');
  const output = field<HTMLTextAreaElement>('#js-output');
  expect(JSON.parse(output.value).recipes).toEqual([
    { name: 'plum', z: 2 }, null, 'pear', { name: 'apple', z: 1 },
  ]);

  field('#js-sort-arrays').click();
  edit('#js-indent', 'tab', 'change');
  expect(output.value).toBe([
    '{',
    '\t"recipes": [',
    '\t\t"pear",',
    '\t\tnull,',
    '\t\t{',
    '\t\t\t"name": "apple",',
    '\t\t\t"z": 1',
    '\t\t},',
    '\t\t{',
    '\t\t\t"name": "plum",',
    '\t\t\t"z": 2',
    '\t\t}',
    '\t]',
    '}',
  ].join('\n'));
});

it('preserves repeated XML elements and copies the JSON after a prefix change and disabling coercion', () => {
  openTool('#jsonsort');
  field('[data-merged-tab="xml"]').click();
  const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
  try {
    edit('#xml-input', '<recipe code="p3"><portion>2</portion><portion>4</portion><ready>false</ready></recipe>');
    const output = field<HTMLTextAreaElement>('#xml-output');
    expect(JSON.parse(output.value)).toEqual({ recipe: { '@code': 'p3', portion: [2, 4], ready: false } });
    edit('#xml-prefix', '_', 'change');
    field('#xml-primitives').click();
    edit('#xml-indent', '0', 'change');
    const exact = '{"recipe":{"_code":"p3","portion":["2","4"],"ready":"false"}}';
    expect(output.value).toBe(exact);
    field('#xml-copy-btn').click();
    expect(writeText.mock.calls).toEqual([[exact]]);

    field('[data-merged-tab="browser"]').click();
    edit('#jb-input', exact);
    field('[data-jb-depth="3"]').click();
    expect(field('[data-jb-select="$.recipe.portion[1]"]').textContent).toContain('"4"');
    field('[data-jb-depth="1"]').click();
    expect(document.querySelector('[data-jb-select="$.recipe.portion[1]"]')).toBeNull();
    expect(field('[data-jb-toggle="$.recipe"]').getAttribute('aria-expanded')).toBe('false');
  } finally {
    writeText.mockRestore();
    field('#tool-picker-back').click();
  }
});
