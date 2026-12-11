// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { beforeAll, expect, it, vi } from 'vitest';
import { field, useOfflineWorkspace } from './support/offline-workspace.ts';

const notifyParent = vi.fn();
const parentOrigin = 'http://localhost:4321';

beforeAll(() => {
  vi.spyOn(window, 'parent', 'get').mockReturnValue({ postMessage: notifyParent } as unknown as Window);
});
useOfflineWorkspace();

function sendFindMessage(data: { type: string; query?: string; delta?: number }) {
  window.dispatchEvent(new MessageEvent('message', { origin: parentOrigin, data }));
}

it('highlights rendered matches, cycles in both directions, and restores text on clear', () => {
  const block = document.createElement('section');
  block.innerHTML = '<p>quince [pear], Quince</p><p>quince jam</p><textarea>quince</textarea>';
  field('main').append(block);
  const marks = () => Array.from(block.querySelectorAll('mark'), (mark) => mark.textContent);
  const active = () => block.querySelector('mark.search-highlight-active');
  const results = (total: number, activeIndex: number) => {
    expect(notifyParent).toHaveBeenLastCalledWith({ type: 'jae-search-results', total, activeIndex }, parentOrigin);
  };

  sendFindMessage({ type: 'jae-search-query', query: 'quince' });
  expect(marks()).toEqual(['quince', 'Quince', 'quince']);
  expect(active()).toBe(block.querySelectorAll('mark')[0]);
  expect(notifyParent).toHaveBeenCalledWith(
    { type: 'jae-search-scroll', top: expect.any(Number) }, parentOrigin,
  );
  results(3, 0);

  sendFindMessage({ type: 'jae-search-step', delta: -1 });
  expect(active()).toBe(block.querySelectorAll('mark')[2]);
  results(3, 2);
  sendFindMessage({ type: 'jae-search-step', delta: 1 });
  expect(active()).toBe(block.querySelectorAll('mark')[0]);
  results(3, 0);

  sendFindMessage({ type: 'jae-search-query', query: '[pear' });
  expect(marks()).toEqual(['[pear']);
  results(1, 0);
  sendFindMessage({ type: 'jae-search-clear' });
  expect(marks()).toEqual([]);
  expect(block.querySelector('p')?.textContent).toBe('quince [pear], Quince');
  expect(block.querySelector('textarea')?.value).toBe('quince');
});

it('returns zero results for a blank search and forwards Find keyboard controls', () => {
  sendFindMessage({ type: 'jae-search-query', query: ' ' });
  expect(notifyParent).toHaveBeenLastCalledWith(
    { type: 'jae-search-results', total: 0, activeIndex: -1 }, parentOrigin,
  );

  const findKey = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, cancelable: true });
  window.dispatchEvent(findKey);
  expect(findKey.defaultPrevented).toBe(true);
  expect(notifyParent).toHaveBeenLastCalledWith({ type: 'jae-search-toggle' }, '*');

  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(notifyParent).toHaveBeenLastCalledWith({ type: 'jae-search-close' }, '*');
});
