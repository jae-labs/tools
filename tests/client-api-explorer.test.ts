// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it, vi } from 'vitest';
import { API_ENDPOINTS } from '../src/shared/openapi.ts';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

it('opens via #openapi alias, filters endpoints, updates curl previews, and executes Try It requests', async () => {
  openTool('#openapi');

  expect(field('#workspace-title').textContent).toBe('API Explorer');
  expect(field('#api-count').textContent).toBe(
    `${API_ENDPOINTS.length} / ${API_ENDPOINTS.length} endpoints`,
  );

  // Filter by path/keyword
  edit('#tool-primary-input', '/api/dns');
  expect(field('#api-count').textContent).toBe(`1 / ${API_ENDPOINTS.length} endpoints`);
  expect(field('#tool-output').textContent).toContain('/api/dns');
  expect(field('#tool-output').textContent).not.toContain('/api/whois');

  // Clear filter and switch category tag
  field('#api-search-clear').click();
  expect(field('#api-count').textContent).toBe(
    `${API_ENDPOINTS.length} / ${API_ENDPOINTS.length} endpoints`,
  );

  field('[data-api-tag="utilities"]').click();
  expect(field('#tool-output').textContent).toContain('/api/epoch');
  expect(field('#tool-output').textContent).not.toContain('/api/dns');

  // Expand /api/epoch and modify a query parameter
  field('[data-api-toggle="get-epoch"]').click();
  expect(field('[data-api-toggle="get-epoch"]').getAttribute('aria-expanded')).toBe('true');

  edit('#api-param-get-epoch-ts', '1700000123');
  expect(field('[data-api-curl="get-epoch"]').textContent).toContain('/api/epoch?ts=1700000123');

  // Mock fetch temporarily for Try It verification without polluting offline-workspace assertions
  const prevFetch = globalThis.fetch;
  const mockFetch = vi.fn(async () =>
    new Response(JSON.stringify({ iso8601: '2023-11-14T22:15:23.000Z' }), {
      status: 200,
      statusText: 'OK',
      headers: { 'Content-Type': 'application/json' },
    }),
  );
  globalThis.fetch = mockFetch as unknown as typeof fetch;

  try {
    field('[data-api-try="get-epoch"]').click();
    await vi.waitFor(() => {
      expect(field('[data-api-response="get-epoch"]').textContent).toContain('2023-11-14T22:15:23.000Z');
    });
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(field('[data-api-response="get-epoch"]').textContent).toContain('200 OK');
  } finally {
    globalThis.fetch = prevFetch;
  }

  field('#tool-picker-back').click();
});
