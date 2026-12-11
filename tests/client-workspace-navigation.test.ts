// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it } from 'vitest';
import { edit, field, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

function press(target: EventTarget, key: string, modifiers: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers });
  target.dispatchEvent(event);
  return event.defaultPrevented;
}

it('keeps focus while cycling and clearing picker results, and ignores Enter on an empty search result', () => {
  const search = field<HTMLInputElement>('#picker-search-input');
  search.focus();
  edit('#picker-search-input', 'converter');
  const results = [...document.querySelectorAll<HTMLElement>('#tool-options [role="option"]')]
    .map((option) => option.dataset.toolId);
  expect(results.length).toBeGreaterThan(1);
  const highlighted = () => field('#tool-options [data-highlighted="true"]').dataset.toolId;

  expect(highlighted()).toBe(results[0]);
  expect(press(search, 'ArrowUp')).toBe(true);
  expect(highlighted()).toBe(results.at(-1));
  expect(press(search, 'ArrowDown')).toBe(true);
  expect(highlighted()).toBe(results[0]);

  edit('#picker-search-input', 'zzzxxyvvq');
  expect(field('#picker-search-count').textContent).toBe('0');
  expect(field('#tool-options').textContent).toContain('No tools matching');
  expect(press(search, 'Enter')).toBe(false);
  expect(field('#tool-workspace').classList.contains('hidden')).toBe(true);

  expect(press(search, 'Escape')).toBe(true);
  expect(search.value).toBe('');
  expect(document.activeElement).toBe(search);
  expect(field('#picker-search-count').textContent).toBe('');
  expect(document.querySelector('#tool-options [data-tool-id="base64"]')).not.toBeNull();

  edit('#picker-search-input', 'zzzxxyvvq');
  field('#picker-search-clear').click();
  expect(search.value).toBe('');
  expect(document.activeElement).toBe(search);
});

it('preserves edits on the first Escape and returns to the same page only after focus leaves the editor', () => {
  history.replaceState(null, '', '/utilities?view=compact');
  field('#tool-options [data-tool-id="base64"]').click();
  const input = field<HTMLTextAreaElement>('#b64-input');
  input.focus();
  edit('#b64-input', 'sample text');
  expect(press(input, 'Escape', { shiftKey: true })).toBe(false);
  expect(document.activeElement).toBe(input);

  expect(press(input, 'Escape')).toBe(false);
  expect(document.activeElement).not.toBe(input);
  expect(input.value).toBe('sample text');
  expect(location.hash).toBe('#base64');
  expect(field('#tool-workspace').classList.contains('hidden')).toBe(false);

  expect(press(document.body, 'Escape')).toBe(true);
  expect(location.hash).toBe('');
  expect(location.pathname + location.search).toBe('/utilities?view=compact');
  expect(field('#tool-workspace').classList.contains('hidden')).toBe(true);
  expect(field('#tool-picker-panel').classList.contains('hidden')).toBe(false);
  expect(document.querySelector('#b64-input')).toBeNull();
});
