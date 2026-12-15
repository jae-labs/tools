import {
  API_ENDPOINTS,
  API_TAGS,
  buildEndpointRequestPreview,
  getDefaultParamValues,
  type ApiEndpointSpec,
  type ApiHttpMethod,
  type ApiTagId,
} from '../../shared/openapi.ts';
import { copyText, escapeHtml } from './ui-helpers.ts';

type TryItMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface TryItResponseState {
  status?: number;
  statusText?: string;
  durationMs: number;
  contentType?: string;
  bodyText: string;
  copyableJson?: string;
  error?: string;
  requestUrl: string;
}

interface EndpointDraftState {
  params: Record<string, string>;
  body: string;
  methodOverride?: TryItMethod;
  loading?: boolean;
  response?: TryItResponseState;
}

const METHOD_BADGE_CLASSES: Record<ApiHttpMethod, string> = {
  GET: 'border-[#00ffff]/40 bg-[#00ffff]/10 text-[#00ffff]',
  POST: 'border-[#f3eb2c]/40 bg-[#f3eb2c]/10 text-[#f3eb2c]',
  DELETE: 'border-rose-500/40 bg-rose-950/30 text-rose-300',
  HEAD: 'border-white/20 bg-white/5 text-[#ccc]',
  ANY: 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300',
};

function matchesEndpoint(endpoint: ApiEndpointSpec, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  if (
    endpoint.path.toLowerCase().includes(q) ||
    endpoint.method.toLowerCase().includes(q) ||
    endpoint.summary.toLowerCase().includes(q) ||
    endpoint.description.toLowerCase().includes(q) ||
    endpoint.tag.toLowerCase().includes(q)
  ) {
    return true;
  }
  if (endpoint.extraMethods?.some((m) => m.toLowerCase().includes(q))) {
    return true;
  }
  return endpoint.params.some(
    (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q),
  );
}

function getEndpointOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null') {
    return window.location.origin;
  }
  return 'https://tools.justanother.engineer';
}

export function mountApiExplorerTool(controlsEl: HTMLElement, outputEl: HTMLElement): () => void {
  let activeTag: ApiTagId | 'all' = 'all';
  let searchQuery = '';
  let activeController: AbortController | null = null;
  let unmounted = false;

  const expandedIds = new Set<string>();
  const drafts = new Map<string, EndpointDraftState>();

  const getDraft = (endpoint: ApiEndpointSpec): EndpointDraftState => {
    let draft = drafts.get(endpoint.id);
    if (!draft) {
      draft = {
        params: getDefaultParamValues(endpoint),
        body: endpoint.body?.example ?? '',
        methodOverride: endpoint.method === 'ANY' ? 'POST' : undefined,
      };
      drafts.set(endpoint.id, draft);
    }
    return draft;
  };

  const countByTag = (tagId: ApiTagId): number =>
    API_ENDPOINTS.filter((ep) => ep.tag === tagId).length;

  controlsEl.innerHTML = `
    <div class="flex flex-col gap-4">
      <div class="flex flex-col sm:flex-row gap-3">
        <div class="relative flex-1">
          <input
            id="tool-primary-input"
            type="text"
            value=""
            placeholder="Filter endpoints by path, method, parameter, or keyword..."
            autocomplete="off"
            spellcheck="false"
            class="cyber-input pr-20"
          />
          <button
            id="api-search-clear"
            type="button"
            class="hidden absolute right-3 top-1/2 -translate-y-1/2 font-fira text-[10px] uppercase tracking-wider text-[#888] hover:text-[#f3eb2c] cursor-pointer"
          >Clear</button>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <a
            id="api-spec-link"
            href="/api/openapi.json"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-black/80 px-3.5 py-2.5 font-fira text-xs text-[#00ffff] hover:border-[#00ffff]/50 transition-colors"
          >/api/openapi.json</a>
          <button
            id="api-copy-spec-btn"
            type="button"
            class="rounded-lg border border-white/15 bg-black/80 px-3.5 py-2.5 font-fira text-xs font-semibold text-[#ccc] hover:border-[#f3eb2c]/50 hover:text-[#f3eb2c] transition-colors cursor-pointer"
          >COPY SPEC URL</button>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <div id="api-tag-pills" role="tablist" aria-label="API Categories" class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            role="tab"
            data-api-tag="all"
            aria-selected="true"
            class="rounded-lg px-3 py-1.5 font-fira text-xs font-semibold transition-all cursor-pointer border"
          >All (${API_ENDPOINTS.length})</button>
          ${API_TAGS.map(
            (tag) => `
              <button
                type="button"
                role="tab"
                data-api-tag="${tag.id}"
                aria-selected="false"
                class="rounded-lg px-3 py-1.5 font-fira text-xs font-semibold transition-all cursor-pointer border"
              >${escapeHtml(tag.name)} (${countByTag(tag.id)})</button>
            `,
          ).join('')}
        </div>
        <span id="api-count" class="font-fira text-[11px] uppercase tracking-wider text-[#858585]"></span>
      </div>
    </div>
  `;

  const searchInput = controlsEl.querySelector<HTMLInputElement>('#tool-primary-input')!;
  const clearBtn = controlsEl.querySelector<HTMLButtonElement>('#api-search-clear')!;
  const copySpecBtn = controlsEl.querySelector<HTMLButtonElement>('#api-copy-spec-btn')!;
  const countEl = controlsEl.querySelector<HTMLElement>('#api-count')!;
  const tagButtons = Array.from(controlsEl.querySelectorAll<HTMLButtonElement>('[data-api-tag]'));

  const syncTagPills = () => {
    for (const btn of tagButtons) {
      const selected = btn.dataset.apiTag === activeTag;
      btn.setAttribute('aria-selected', selected ? 'true' : 'false');
      btn.className = `rounded-lg px-3 py-1.5 font-fira text-xs font-semibold transition-all cursor-pointer border ${
        selected
          ? 'bg-[#00ffff]/15 text-[#00ffff] border-[#00ffff]/50 shadow-[0_0_14px_rgba(0,255,255,0.12)]'
          : 'bg-black/70 text-[#8e8e8e] border-white/10 hover:text-white hover:border-white/25'
      }`;
    }
  };

  const renderPanelContent = (endpoint: ApiEndpointSpec): string => {
    const draft = getDraft(endpoint);
    const origin = getEndpointOrigin();
    const preview = buildEndpointRequestPreview(
      endpoint,
      draft.params,
      origin,
      draft.body,
      draft.methodOverride,
    );

    const methodSelectHtml =
      endpoint.method === 'ANY'
        ? `
          <div class="flex flex-col gap-1">
            <label for="api-method-${endpoint.id}" class="font-fira text-[10px] uppercase tracking-wider text-[#858585]">Method</label>
            <select id="api-method-${endpoint.id}" data-api-method="${endpoint.id}" class="cyber-input !py-2 !text-xs">
              ${(['POST', 'GET', 'PUT', 'PATCH', 'DELETE'] as const)
                .map(
                  (m) =>
                    `<option value="${m}" ${preview.method === m ? 'selected' : ''}>${m}</option>`,
                )
                .join('')}
            </select>
          </div>
        `
        : '';

    const paramsHtml =
      endpoint.params.length > 0
        ? `
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            ${methodSelectHtml}
            ${endpoint.params
              .map((param) => {
                const inputId = `api-param-${endpoint.id}-${param.name}`;
                const val = draft.params[param.name] ?? '';
                const reqBadge = param.required
                  ? `<span class="text-[#f3eb2c] ml-1">*</span>`
                  : '';
                const defaultNote = param.defaultValue
                  ? `default: ${param.defaultValue}`
                  : param.example
                    ? `e.g. ${param.example}`
                    : '';

                const fieldControl = param.enum?.length
                  ? `
                    <select
                      id="${inputId}"
                      data-api-param="${escapeHtml(param.name)}"
                      class="cyber-input !py-2 !text-xs"
                    >
                      ${
                        param.required
                          ? ''
                          : `<option value="" ${val === '' ? 'selected' : ''}>(omit / ${escapeHtml(param.defaultValue ?? 'default')})</option>`
                      }
                      ${param.enum
                        .map(
                          (opt) =>
                            `<option value="${escapeHtml(opt)}" ${val === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`,
                        )
                        .join('')}
                    </select>
                  `
                  : `
                    <input
                      id="${inputId}"
                      type="text"
                      value="${escapeHtml(val)}"
                      placeholder="${escapeHtml(defaultNote)}"
                      autocomplete="off"
                      spellcheck="false"
                      data-api-param="${escapeHtml(param.name)}"
                      class="cyber-input !py-2 !text-xs"
                    />
                  `;

                return `
                  <div class="flex flex-col gap-1">
                    <div class="flex items-baseline justify-between gap-2">
                      <label for="${inputId}" class="font-fira text-[11px] font-semibold text-[#ddd]">
                        ${escapeHtml(param.name)}${reqBadge}
                        <span class="text-[10px] font-normal text-[#777] ml-1">(${param.in}, ${param.type})</span>
                      </label>
                    </div>
                    ${fieldControl}
                    <p class="text-[11px] text-[#858585] leading-snug">${escapeHtml(param.description)}</p>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
        : methodSelectHtml
          ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-3">${methodSelectHtml}</div>`
          : `<p class="font-fira text-[11px] text-[#777]">No query or path parameters required.</p>`;

    const bodyHtml = endpoint.body
      ? `
        <div class="flex flex-col gap-1.5">
          <div class="flex items-center justify-between gap-2">
            <label for="api-body-${endpoint.id}" class="font-fira text-[11px] font-semibold text-[#ddd]">
              Request Body
              <span class="text-[10px] font-normal text-[#777] ml-1">(${escapeHtml(endpoint.body.contentType)})</span>
            </label>
          </div>
          <textarea
            id="api-body-${endpoint.id}"
            rows="4"
            spellcheck="false"
            data-api-body="${endpoint.id}"
            class="cyber-input font-fira text-xs leading-relaxed resize-y"
          >${escapeHtml(draft.body)}</textarea>
          <p class="text-[11px] text-[#858585]">${escapeHtml(endpoint.body.description)}</p>
        </div>
      `
      : '';

    const streamWarning = endpoint.streamNote
      ? `<div class="rounded-lg border border-amber-500/30 bg-amber-950/20 px-3 py-2 font-fira text-[11px] text-amber-200">${escapeHtml(endpoint.streamNote)}</div>`
      : '';

    return `
      <div class="flex flex-col gap-4 border-t border-white/10 pt-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="text-xs text-[#bbb] leading-relaxed">${escapeHtml(endpoint.description)}</p>
          <div class="flex items-center gap-1.5 shrink-0">
            ${
              endpoint.extraMethods?.length
                ? `<span class="rounded border border-white/15 bg-white/5 px-2 py-0.5 font-fira text-[10px] text-[#aaa]">Also: ${escapeHtml(endpoint.extraMethods.join(', '))}</span>`
                : ''
            }
            <span class="rounded border border-white/15 bg-black px-2 py-0.5 font-fira text-[10px] text-[#888]">${escapeHtml(endpoint.responseType)}</span>
          </div>
        </div>

        ${streamWarning}
        ${paramsHtml}
        ${bodyHtml}

        <div class="rounded-xl border border-white/10 bg-black/80 p-3 flex flex-col gap-2">
          <div class="flex items-center justify-between gap-2">
            <span class="font-fira text-[10px] uppercase tracking-[0.16em] text-[#777]">Request Preview</span>
            <div class="flex items-center gap-2">
              <button
                type="button"
                data-api-copy-curl="${endpoint.id}"
                class="rounded border border-white/15 bg-white/5 px-2.5 py-1 font-fira text-[10px] font-semibold text-[#ccc] hover:border-[#00ffff]/50 hover:text-[#00ffff] transition-colors cursor-pointer"
              >COPY CURL</button>
              <button
                type="button"
                data-api-try="${endpoint.id}"
                ${draft.loading ? 'disabled' : ''}
                class="rounded bg-[#f3eb2c] px-3 py-1 font-fira text-[10px] font-bold uppercase tracking-wider text-black hover:bg-[#fbf36a] disabled:opacity-50 transition-colors cursor-pointer"
              >${draft.loading ? 'RUNNING...' : 'TRY IT'}</button>
            </div>
          </div>
          <pre data-api-curl="${endpoint.id}" class="overflow-x-auto font-fira text-xs text-[#00ffff] whitespace-pre-wrap break-all">${escapeHtml(preview.curl)}</pre>
        </div>

        <div data-api-response="${endpoint.id}">${renderResponseHtml(endpoint.id, draft.response)}</div>
      </div>
    `;
  };

  const renderResponseHtml = (endpointId: string, res?: TryItResponseState): string => {
    if (!res) return '';
    if (res.error) {
      return `
        <div class="rounded-xl border border-rose-500/40 bg-rose-950/20 p-3.5 font-fira text-xs text-rose-300">
          <span class="font-bold text-rose-400 uppercase mr-2">[ERROR]</span>
          <span>${escapeHtml(res.error)}</span>
        </div>
      `;
    }

    const ok = (res.status ?? 0) >= 200 && (res.status ?? 0) < 400;
    const statusClass = ok
      ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
      : 'border-rose-500/40 bg-rose-950/30 text-rose-300';

    return `
      <div class="rounded-xl border border-white/10 bg-[#050505] p-3.5 flex flex-col gap-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="rounded-full border px-2.5 py-0.5 font-fira text-[10px] font-bold ${statusClass}">
              ${escapeHtml(`${res.status ?? 0} ${res.statusText ?? ''}`.trim())}
            </span>
            <span class="font-fira text-[10px] text-[#888]">${res.durationMs} ms</span>
            ${
              res.contentType
                ? `<span class="font-fira text-[10px] text-[#666]">${escapeHtml(res.contentType)}</span>`
                : ''
            }
          </div>
          ${
            res.copyableJson
              ? `<button type="button" data-api-copy-res="${endpointId}" class="rounded border border-white/15 bg-white/5 px-2.5 py-1 font-fira text-[10px] font-semibold text-[#ccc] hover:border-[#00ffff]/50 hover:text-[#00ffff] transition-colors cursor-pointer">COPY JSON</button>`
              : ''
          }
        </div>
        <pre class="max-h-96 overflow-auto font-fira text-xs text-[#d8d8d8] leading-relaxed whitespace-pre-wrap break-words">${escapeHtml(res.bodyText)}</pre>
      </div>
    `;
  };

  const renderCardHtml = (endpoint: ApiEndpointSpec): string => {
    const isExpanded = expandedIds.has(endpoint.id);
    const badgeClass = METHOD_BADGE_CLASSES[endpoint.method];
    return `
      <article data-api-card="${endpoint.id}" class="rounded-xl border ${
        isExpanded ? 'border-[#00ffff]/40 bg-[#060606]' : 'border-white/10 bg-[#050505] hover:border-white/25'
      } transition-colors">
        <button
          type="button"
          data-api-toggle="${endpoint.id}"
          aria-expanded="${isExpanded ? 'true' : 'false'}"
          class="w-full flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-3.5 text-left cursor-pointer"
        >
          <div class="flex items-center gap-3 min-w-0">
            <span class="inline-flex justify-center min-w-[60px] rounded border px-2 py-0.5 font-fira text-[10px] font-bold uppercase tracking-wider shrink-0 ${badgeClass}">${escapeHtml(endpoint.method)}</span>
            <code class="font-fira text-xs sm:text-sm font-semibold text-white truncate">${escapeHtml(endpoint.path)}</code>
          </div>
          <div class="flex items-center gap-3 min-w-0">
            <span class="text-xs text-[#999] truncate">${escapeHtml(endpoint.summary)}</span>
            <span class="font-fira text-xs text-[#00ffff] shrink-0">${isExpanded ? '−' : '+'}</span>
          </div>
        </button>
        <div data-api-panel="${endpoint.id}" class="${isExpanded ? 'px-4 pb-4' : 'hidden'}">
          ${isExpanded ? renderPanelContent(endpoint) : ''}
        </div>
      </article>
    `;
  };

  const updateCardPreviewAndDraft = (cardEl: HTMLElement, endpoint: ApiEndpointSpec) => {
    const draft = getDraft(endpoint);
    const preview = buildEndpointRequestPreview(
      endpoint,
      draft.params,
      getEndpointOrigin(),
      draft.body,
      draft.methodOverride,
    );
    const curlEl = cardEl.querySelector<HTMLElement>(`[data-api-curl="${endpoint.id}"]`);
    if (curlEl) {
      curlEl.textContent = preview.curl;
    }
  };

  const runTryIt = async (endpoint: ApiEndpointSpec) => {
    activeController?.abort();
    const controller = new AbortController();
    activeController = controller;

    const draft = getDraft(endpoint);
    const preview = buildEndpointRequestPreview(
      endpoint,
      draft.params,
      getEndpointOrigin(),
      draft.body,
      draft.methodOverride,
    );

    draft.loading = true;
    const panelEl = outputEl.querySelector<HTMLElement>(`[data-api-panel="${endpoint.id}"]`);
    const tryBtn = panelEl?.querySelector<HTMLButtonElement>(`[data-api-try="${endpoint.id}"]`);
    const responseEl = panelEl?.querySelector<HTMLElement>(`[data-api-response="${endpoint.id}"]`);
    if (tryBtn) {
      tryBtn.disabled = true;
      tryBtn.textContent = 'RUNNING...';
    }

    const startedAt = performance.now();
    try {
      const fetchInit: RequestInit = {
        method: preview.method,
        headers: {
          Accept: endpoint.responseType === 'text/event-stream' ? 'text/event-stream' : 'application/json, */*',
          ...preview.headers,
        },
        signal: controller.signal,
      };
      if (preview.body !== null) {
        fetchInit.body = preview.body;
      }

      const res = await fetch(preview.path, fetchInit);
      const durationMs = Math.round(performance.now() - startedAt);
      const contentType = res.headers.get('content-type') ?? '';

      let bodyText = '';
      let copyableJson: string | undefined;

      if (contentType.includes('application/octet-stream')) {
        const buffer = await res.arrayBuffer();
        const headerBytes = res.headers.get('x-payload-bytes');
        bodyText = JSON.stringify(
          {
            binaryStream: true,
            bytesReceived: buffer.byteLength,
            declaredPayloadBytes: headerBytes ? Number(headerBytes) : buffer.byteLength,
            contentType,
          },
          null,
          2,
        );
        copyableJson = bodyText;
      } else if (contentType.includes('text/event-stream')) {
        const reader = res.body?.getReader();
        let snippet = '';
        if (reader) {
          const { value } = await reader.read();
          snippet = value ? new TextDecoder().decode(value) : '';
          await reader.cancel().catch(() => undefined);
        }
        controller.abort();
        bodyText = snippet.trim() || '(SSE stream opened and closed after initial snapshot)';
      } else {
        const raw = await res.text();
        try {
          const parsed = JSON.parse(raw) as unknown;
          bodyText = JSON.stringify(parsed, null, 2);
          copyableJson = bodyText;
        } catch {
          bodyText = raw || '(empty response body)';
        }
      }

      draft.response = {
        status: res.status,
        statusText: res.statusText,
        durationMs,
        contentType,
        bodyText,
        copyableJson,
        requestUrl: preview.url,
      };
    } catch (err) {
      if (controller.signal.aborted && !unmounted && activeController !== controller) {
        return;
      }
      const durationMs = Math.round(performance.now() - startedAt);
      draft.response = {
        durationMs,
        bodyText: '',
        error: err instanceof Error ? err.message : 'Request failed',
        requestUrl: preview.url,
      };
    } finally {
      draft.loading = false;
      if (!unmounted && responseEl) {
        responseEl.innerHTML = renderResponseHtml(endpoint.id, draft.response);
      }
      if (!unmounted && tryBtn) {
        tryBtn.disabled = false;
        tryBtn.textContent = 'TRY IT';
      }
    }
  };

  const renderList = () => {
    const filtered = API_ENDPOINTS.filter((ep) => {
      if (activeTag !== 'all' && ep.tag !== activeTag) return false;
      return matchesEndpoint(ep, searchQuery.trim());
    });

    countEl.textContent = `${filtered.length} / ${API_ENDPOINTS.length} endpoints`;
    clearBtn.classList.toggle('hidden', searchQuery === '');

    if (filtered.length === 0) {
      outputEl.innerHTML = `
        <div class="rounded-xl border border-white/10 bg-[#050505] p-6 text-center font-fira text-xs text-[#888]">
          No endpoints match "${escapeHtml(searchQuery.trim())}".
        </div>
      `;
      return;
    }

    if (activeTag === 'all' && searchQuery.trim() === '') {
      outputEl.innerHTML = `
        <div class="flex flex-col gap-6">
          ${API_TAGS.map((tag) => {
            const items = filtered.filter((ep) => ep.tag === tag.id);
            if (items.length === 0) return '';
            return `
              <section class="flex flex-col gap-2.5">
                <div class="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-1.5">
                  <h3 class="font-fira text-xs font-bold uppercase tracking-[0.16em] text-[#f3eb2c]">${escapeHtml(tag.name)}</h3>
                  <span class="font-fira text-[10px] text-[#777]">${items.length} endpoints</span>
                </div>
                <div class="flex flex-col gap-2">
                  ${items.map(renderCardHtml).join('')}
                </div>
              </section>
            `;
          }).join('')}
        </div>
      `;
    } else {
      outputEl.innerHTML = `
        <div class="flex flex-col gap-2">
          ${filtered.map(renderCardHtml).join('')}
        </div>
      `;
    }
  };

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    renderList();
  });

  clearBtn.addEventListener('click', () => {
    searchQuery = '';
    searchInput.value = '';
    searchInput.focus();
    renderList();
  });

  copySpecBtn.addEventListener('click', () => {
    const specUrl = `${getEndpointOrigin().replace(/\/+$/, '')}/api/openapi.json`;
    void copyText(specUrl, copySpecBtn, 'COPY SPEC URL');
  });

  for (const btn of tagButtons) {
    btn.addEventListener('click', () => {
      const next = (btn.dataset.apiTag ?? 'all') as ApiTagId | 'all';
      if (next === activeTag) return;
      activeTag = next;
      syncTagPills();
      renderList();
    });
  }

  const handleOutputClick = (event: Event) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;

    const toggleBtn = target.closest<HTMLElement>('[data-api-toggle]');
    if (toggleBtn) {
      const id = toggleBtn.dataset.apiToggle;
      if (!id) return;
      if (expandedIds.has(id)) {
        expandedIds.delete(id);
      } else {
        expandedIds.add(id);
      }
      renderList();
      return;
    }

    const copyCurlBtn = target.closest<HTMLElement>('[data-api-copy-curl]');
    if (copyCurlBtn) {
      const id = copyCurlBtn.dataset.apiCopyCurl;
      const endpoint = API_ENDPOINTS.find((ep) => ep.id === id);
      if (!endpoint) return;
      const draft = getDraft(endpoint);
      const preview = buildEndpointRequestPreview(
        endpoint,
        draft.params,
        getEndpointOrigin(),
        draft.body,
        draft.methodOverride,
      );
      void copyText(preview.curl, copyCurlBtn, 'COPY CURL');
      return;
    }

    const tryBtn = target.closest<HTMLElement>('[data-api-try]');
    if (tryBtn) {
      const id = tryBtn.dataset.apiTry;
      const endpoint = API_ENDPOINTS.find((ep) => ep.id === id);
      if (endpoint) void runTryIt(endpoint);
      return;
    }

    const copyResBtn = target.closest<HTMLElement>('[data-api-copy-res]');
    if (copyResBtn) {
      const id = copyResBtn.dataset.apiCopyRes;
      if (!id) return;
      const json = drafts.get(id)?.response?.copyableJson;
      if (json) {
        void copyText(json, copyResBtn, 'COPY JSON');
      }
    }
  };

  outputEl.addEventListener('click', handleOutputClick);

  const handleFieldUpdate = (event: Event) => {
    const target = event.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null;
    if (!target) return;
    const cardEl = target.closest<HTMLElement>('[data-api-card]');
    const endpointId = cardEl?.dataset.apiCard;
    if (!cardEl || !endpointId) return;
    const endpoint = API_ENDPOINTS.find((ep) => ep.id === endpointId);
    if (!endpoint) return;
    const draft = getDraft(endpoint);

    const paramName = target.dataset.apiParam;
    if (paramName) {
      draft.params[paramName] = target.value;
      updateCardPreviewAndDraft(cardEl, endpoint);
      return;
    }

    if (target.dataset.apiBody) {
      draft.body = target.value;
      updateCardPreviewAndDraft(cardEl, endpoint);
      return;
    }

    if (target.dataset.apiMethod) {
      draft.methodOverride = target.value as TryItMethod;
      updateCardPreviewAndDraft(cardEl, endpoint);
    }
  };

  outputEl.addEventListener('input', handleFieldUpdate);
  outputEl.addEventListener('change', handleFieldUpdate);

  syncTagPills();
  renderList();

  return () => {
    unmounted = true;
    activeController?.abort();
    activeController = null;
    outputEl.removeEventListener('click', handleOutputClick);
    outputEl.removeEventListener('input', handleFieldUpdate);
    outputEl.removeEventListener('change', handleFieldUpdate);
  };
}
