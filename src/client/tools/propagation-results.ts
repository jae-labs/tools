import { escapeHtml } from './ui-helpers.ts';

interface PropagationResultRow {
  label: string;
  provider: string;
  countryCode: string;
  kind: 'prisma-region' | 'global-resolver';
  status: 'ok' | 'mismatch' | 'missing' | 'error';
  values: readonly string[];
  ttl: number | null;
  latencyMs: number;
  error?: string;
}

interface PropagationResults {
  summary: {
    scored: readonly PropagationResultRow[];
    consensusValues: readonly string[];
    matchedCount: number;
    mismatchCount: number;
    missingCount: number;
    errorCount: number;
  };
  totalCheckpoints: number;
  currentQueryName: string;
  currentType: string;
  inProgress: boolean;
}

type StatCard = (
  label: string, value: string, accent: 'white' | 'yellow' | 'cyan' | 'green' | 'red',
) => string;

function countryCodeToFlag(code: string): string {
  const upper = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return '🌐';
  return String.fromCodePoint(0x1f1e6 + upper.charCodeAt(0) - 65, 0x1f1e6 + upper.charCodeAt(1) - 65);
}

function renderPropagationStatusGlyph(status: PropagationResultRow['status']): string {
  if (status === 'ok') {
    return `<span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/45 text-emerald-400 font-bold text-xs" title="Matched">✓</span>`;
  }
  if (status === 'mismatch') {
    return `<span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/20 border border-amber-500/45 text-amber-300 font-bold text-xs" title="Different value vs consensus">!</span>`;
  }
  if (status === 'missing') {
    return `<span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/10 border border-white/20 text-[#858585] font-bold text-xs" title="No record returned">—</span>`;
  }
  return `<span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-500/20 border border-red-500/45 text-red-400 font-bold text-xs" title="Lookup error">✕</span>`;
}

// Render only the display fields of a precomputed result; the caller owns data acquisition.
export function renderPropagationResults(
  outputEl: HTMLElement,
  { summary, totalCheckpoints, currentQueryName, currentType, inProgress }: PropagationResults,
  statCard: StatCard,
): void {
  const maxRtt = summary.scored.length > 0 ? Math.max(...summary.scored.map((i) => i.latencyMs)) : 0;
  const propPct = summary.scored.length > 0 ? Math.round((summary.matchedCount / summary.scored.length) * 100) : 0;
  const scanPct = totalCheckpoints > 0 ? Math.min(100, Math.round((summary.scored.length / totalCheckpoints) * 100)) : 0;
  const consensusDisplay = summary.consensusValues.length > 0 ? summary.consensusValues[0] : '--';

  outputEl.querySelector('#prop-stats')!.innerHTML = `
      ${statCard('CONSENSUS', consensusDisplay, 'cyan')}
      ${statCard('PROPAGATED', `${summary.matchedCount} / ${summary.scored.length} (${propPct}%)`, summary.matchedCount === summary.scored.length && summary.scored.length > 0 ? 'green' : 'yellow')}
      ${statCard('MISMATCH', String(summary.mismatchCount), summary.mismatchCount > 0 ? 'red' : 'white')}
      ${statCard('NO RECORD / ERR', String(summary.missingCount + summary.errorCount), summary.missingCount + summary.errorCount > 0 ? 'red' : 'white')}
      ${statCard('MAX RTT', maxRtt > 0 ? `${maxRtt} ms` : '--', 'white')}
    `;

  outputEl.querySelector('#prop-progress')!.innerHTML = inProgress
    ? `
        <div class="rounded-xl border border-[#f3eb2c]/25 bg-[#050505] p-3">
          <div class="flex items-center justify-between font-fira text-[11px] text-[#f3eb2c] mb-1.5">
            <span>Querying Prisma regions &amp; global resolvers (${summary.scored.length}/${totalCheckpoints})...</span>
            <span>${scanPct}%</span>
          </div>
          <div class="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div class="h-full bg-[#f3eb2c] transition-all duration-200" style="width:${scanPct}%"></div>
          </div>
        </div>
      `
    : '';

  outputEl.querySelector('#prop-rows')!.innerHTML = summary.scored
    .map((item) => {
      const valueHtml =
        item.values.length > 0
          ? item.values.map((v) => `<div class="text-white break-all">${escapeHtml(v)}</div>`).join('')
          : item.error
            ? `<div class="text-red-400 text-[11px]">${escapeHtml(item.error)}</div>`
            : `<div class="text-[#858585] text-[11px]">No ${escapeHtml(currentType)} record</div>`;

      const regionTag =
        item.kind === 'prisma-region'
          ? `<span class="px-1.5 py-0.5 rounded bg-[#f3eb2c]/15 border border-[#f3eb2c]/35 text-[#f3eb2c] text-[9px] uppercase tracking-wider">PRISMA</span>`
          : `<span class="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[#858585] text-[9px] uppercase tracking-wider">RESOLVER</span>`;

      return `
          <div class="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-white/[0.02] font-fira text-xs">
            <div class="min-w-0">
              <div class="flex items-center gap-2 text-white font-semibold truncate">
                <span aria-hidden="true">${countryCodeToFlag(item.countryCode)}</span>
                <span class="truncate">${escapeHtml(item.label)}</span>
                ${regionTag}
              </div>
              <div class="text-[11px] text-[#858585] mt-0.5 flex items-center gap-2">
                <span>${escapeHtml(item.provider)}</span>
                <span class="text-white/20">•</span>
                <span class="text-[#00ffff]">${item.latencyMs} ms</span>
                ${item.ttl !== null ? `<span class="text-white/20">•</span><span>TTL ${item.ttl}s</span>` : ''}
              </div>
            </div>
            <div class="flex items-center gap-3 shrink-0 text-right">
              <div class="max-w-[220px]">${valueHtml}</div>
              ${renderPropagationStatusGlyph(item.status)}
            </div>
          </div>
        `;
    })
    .join('');

  // Answer distribution breakdown
  const buckets = new Map<string, { label: string; count: number; status: PropagationResultRow['status'] }>();
  for (const item of summary.scored) {
    const key = item.values.length > 0 ? item.values.join(', ') : item.error ? `Error: ${item.error}` : 'No record';
    const existing = buckets.get(key);
    if (existing) existing.count += 1;
    else buckets.set(key, { label: key, count: 1, status: item.status });
  }
  const bucketRows = Array.from(buckets.values())
    .sort((a, b) => b.count - a.count)
    .map((b) => {
      const pct = summary.scored.length > 0 ? Math.round((b.count / summary.scored.length) * 100) : 0;
      const barColor =
        b.status === 'ok' ? 'bg-emerald-400' : b.status === 'mismatch' ? 'bg-amber-400' : 'bg-red-400';
      return `
          <div class="font-fira text-xs">
            <div class="flex items-center justify-between gap-2 mb-1">
              <span class="text-white break-all">${escapeHtml(b.label)}</span>
              <span class="text-[#aaa] shrink-0">${b.count}/${summary.scored.length} (${pct}%)</span>
            </div>
            <div class="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div class="h-full ${barColor}" style="width:${pct}%"></div>
            </div>
          </div>
        `;
    })
    .join('');

  outputEl.querySelector('#prop-consensus')!.innerHTML = `
      <p class="font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-3">ANSWER DISTRIBUTION (${escapeHtml(currentQueryName)} · ${escapeHtml(currentType)})</p>
      <div class="flex flex-col gap-3">${bucketRows || '<span class="font-fira text-xs text-[#858585]">Waiting for answers...</span>'}</div>
    `;
}
