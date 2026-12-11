// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

it('opens an offline tool from the keyboard picker and returns without losing the URL path', () => {
  history.replaceState(null, '', '/utilities?view=compact');
  const search = field<HTMLInputElement>('#picker-search-input');
  edit('#picker-search-input', 'unit converter');
  search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  expect(location.hash).toBe('#units');
  expect(field('#workspace-title').textContent).toBe('Unit Converter');
  expect(field('#tool-workspace').classList.contains('hidden')).toBe(false);

  edit('#eta-size', '2');
  edit('#eta-speed', '80');
  expect(field('#eta-result').textContent).toBe('3m 20s');
  edit('#eta-speed', '0');
  expect(field('#eta-result').textContent).toBe('--');

  field('#tool-picker-back').click();
  expect(location.hash).toBe('');
  expect(location.pathname + location.search).toBe('/utilities?view=compact');
  expect(field('#tool-workspace').classList.contains('hidden')).toBe(true);
  expect(field('#tool-picker-panel').classList.contains('hidden')).toBe(false);
});

it('loads the JSON Browser alias, selects an escaped key, and clears results on invalid JSON', () => {
  openTool('#jsonbrowser');
  expect(field('[role="tab"][aria-selected="true"]').textContent).toBe('Tree Browser');
  edit('#jb-input', '{"inventory":[{"item.name":"pear"},{"item.name":"plum"}]}');
  edit('#jb-search', 'plum');
  expect(field('#jb-match-count').textContent).toBe('1 match');
  const item = Array.from(document.querySelectorAll<HTMLElement>('[data-jb-select]'))
    .find((button) => button.textContent?.includes('"plum"'));
  expect(item).toBeDefined();
  item?.click();
  expect(field('#jb-selected-path').textContent).toBe('$.inventory[1]["item.name"]');

  edit('#jb-input', '{"inventory":');
  expect(field('#tool-output').textContent).toContain('Invalid JSON:');
  expect(document.querySelector('#jb-selected-path')).toBeNull();
});

it('runs and edits assertions in the regex workspace', () => {
  openTool('#regex');
  edit('#tool-primary-input', '^pear$');
  field('[data-rx-panel="tests"]').click();
  for (let i = 0; i < 3; i++) field('[data-rx-ut-del="0"]').click();
  field('#rx-add-test').click();
  edit('[data-rx-ut-input="0"]', 'pear', 'change');
  expect(field('#tool-output').textContent).toContain('Assertion Suite (1/1 passing)');
  edit('[data-rx-ut-expect="0"]', 'should_not_match', 'change');
  expect(field('#tool-output').textContent).toContain('Assertion Suite (0/1 passing)');
  edit('[data-rx-ut-input="0"]', 'plum', 'change');
  expect(field('#tool-output').textContent).toContain('Assertion Suite (1/1 passing)');
});

it('converts an explicit UTC leap-day form and breaks elapsed time into days and hours', () => {
  openTool('#epoch');
  for (const [part, value] of Object.entries({ yr: '2000', mo: '2', dy: '29', hr: '12', mn: '34', sc: '56' })) {
    edit(`#ep-${part}`, value);
  }
  edit('#ep-tz', 'utc', 'change');
  field('#epoch-human-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  expect(field('#tool-output').textContent).toContain('2000-02-29T12:34:56.000Z');
  edit('#ep-dur-sec', '90061');
  expect(field('#ep-dur-out').textContent).toBe('1 day, 1 hour, 1 minute, 1 second');
  field('#tool-picker-back').click();
});

it('keeps separate length and formatting rules for PINs and memorable phrases', () => {
  openTool('#password');
  field('[data-pw-type="pin"]').click();
  edit('#pw-length-num', '30');
  field('#pw-length-num').dispatchEvent(new Event('blur'));
  expect(field<HTMLInputElement>('#pw-length-num').value).toBe('16');
  expect(field('#pw-display-text').textContent?.trim()).toMatch(/^\d{16}$/);

  field('[data-pw-type="memorable"]').click();
  edit('#pw-length-num', '3');
  edit('#pw-opt-sep', 'period', 'change');
  for (const selector of ['#pw-opt-capitalize', '#pw-opt-inc-num']) {
    const toggle = field(selector);
    if (toggle.getAttribute('aria-checked') === 'true') toggle.click();
    expect(toggle.getAttribute('aria-checked')).toBe('false');
  }
  expect(field('#pw-display-text').textContent?.trim()).toMatch(/^[a-z]+\.[a-z]+\.[a-z]+$/);

  field('[data-pw-type="pin"]').click();
  expect(field<HTMLInputElement>('#pw-length-num').value).toBe('16');
  expect(field('#pw-display-text').textContent?.trim()).toMatch(/^\d{16}$/);
});

it('sorts keys and arrays with the selected order and reuses the result as input', () => {
  openTool('#jsonsort');
  edit('#js-input', '{"apples":1,"pears":[2,1,3],"dates":2}');
  edit('#js-indent', '0', 'change');
  const output = field<HTMLTextAreaElement>('#js-output');
  expect(output.value).toBe('{"apples":1,"dates":2,"pears":[2,1,3]}');
  field('#js-desc').click();
  field('#js-sort-arrays').click();
  expect(output.value).toBe('{"pears":[3,2,1],"dates":2,"apples":1}');

  field('#js-use-sorted').click();
  expect(field<HTMLTextAreaElement>('#js-input').value).toBe(output.value);
  field('#js-clear-btn').click();
  expect(output.value).toBe('');
  expect(field('#js-input-status').textContent).toBe('EMPTY');
});

it('wires banner fill, frame and comment settings into the text users export', () => {
  openTool('#ascii');
  expect(field<HTMLInputElement>('#ascii-fill').disabled).toBe(true);
  edit('#tool-primary-input', '!');
  edit('#ascii-style', 'banner', 'change');
  expect(field<HTMLInputElement>('#ascii-fill').disabled).toBe(false);
  edit('#ascii-fill', '*');
  edit('#ascii-frame', 'single', 'change');
  edit('#ascii-comment', '/*', 'change');
  expect(field('#tool-output pre').textContent).toBe([
    '/*', ' * ┌───┐', ' * │ * │', ' * │ * │', ' * │ * │',
    ' * │   │', ' * │ * │', ' * └───┘', ' */',
  ].join('\n'));
});

it('uses diameter, not the hidden rectangle width, to size a round bed', () => {
  openTool('#soil');
  edit('#soil-shape', 'circle', 'change');
  expect(field('#soil-length-label').textContent).toBe('Diameter');
  expect(field('#soil-width-wrap').classList.contains('hidden')).toBe(true);
  edit('#soil-length', '2');
  edit('#soil-length-unit', 'm', 'change');
  edit('#soil-depth', '10');
  edit('#soil-depth-unit', 'cm', 'change');
  edit('#soil-beds', '1');
  edit('#soil-buffer', '0', 'change');
  edit('#soil-custom-bag', '50');
  expect(field('#soil-stats-output [title="314 L"]').textContent).toBe('314 L');
  expect(field('#soil-custom-summary').textContent).toContain('7 bags');
});
