import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, expect, vi } from 'vitest';

export function field<T extends HTMLElement = HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing workspace element: ${selector}`);
  return element;
}

export function edit(selector: string, value: string, event = 'input') {
  const element = field<HTMLInputElement>(selector);
  element.value = value;
  element.dispatchEvent(new Event(event, { bubbles: true }));
}

export function openTool(hash: string) {
  history.replaceState(null, '', `/${hash}`);
  window.dispatchEvent(new Event('hashchange'));
}

export function useOfflineWorkspace() {
  const requests: string[] = [];
  beforeAll(async () => {
    const markup = readFileSync('index.html', 'utf8');
    const app = new DOMParser().parseFromString(markup, 'text/html');
    app.querySelectorAll('script, link, iframe').forEach((script) => script.remove());
    document.body.innerHTML = app.body.innerHTML;
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const offlineFetch = async (url: string) => {
      requests.push(url);
      if (url !== '/api/me') throw new Error(`Unexpected request in the offline workspace: ${url}`);
      return new Response('{"client":{"ip":"192.0.2.1"},"geo":null}');
    };
    vi.stubGlobal('fetch', offlineFetch);
    vi.spyOn(window, 'fetch').mockImplementation(offlineFetch as typeof fetch);
    await import('../../src/client/main.ts');
  });

  afterAll(() => {
    expect(requests).toEqual(['/api/me']);
    vi.restoreAllMocks();
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  });
}
