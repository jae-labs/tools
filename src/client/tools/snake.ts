import { suits } from '../../shared/snake-styles.ts';
import { detectRegionFromHost, resolveRegionNodes } from '../../shared/regions.ts';
import { restoreTrail, type Snake, POWERS, TICK_MS, type GameState } from '../../shared/snake.ts';
import { SnakeGame } from '../../shared/snake-engine.ts';
import { validateSnakeName } from '../../shared/snake-name.ts';
import { BACKGROUNDS, DEFAULT_BACKGROUND_ID, getBackground, type BackgroundId } from './snake-backgrounds.ts';
import { effects, createRenderer } from './snake-render.ts';

const BG_STORAGE_KEY = 'snakey-bg';
const BEST_STORAGE_KEY = 'snakey-best';
const DOUBLE_TAP_MS = 340;
const PROBE_TIMEOUT_MS = 3500;
const CONNECT_TIMEOUT_MS = 5000;

interface LeaderboardEntry {
  name: string;
  score: number;
  length: number;
  gamesPlayed: number;
  updatedAt: string;
}

interface ServerEntry {
  id: string;
  code: string;
  label: string;
  city: string;
  url: string;
  latency: number | null;
  players: number | null;
  online: boolean | null; // null while probing
}

function readSavedBackground(): BackgroundId {
  try {
    return getBackground(localStorage.getItem(BG_STORAGE_KEY)).id;
  } catch {
    return DEFAULT_BACKGROUND_ID;
  }
}

function saveBackground(id: BackgroundId) {
  try {
    localStorage.setItem(BG_STORAGE_KEY, id);
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

function readBestScore(): number {
  try {
    const raw = Number(localStorage.getItem(BEST_STORAGE_KEY));
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score: number) {
  try {
    localStorage.setItem(BEST_STORAGE_KEY, String(Math.max(0, Math.floor(score))));
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

function signalTier(server: ServerEntry): { bars: number; cls: string; text: string } {
  if (server.online === false) return { bars: 0, cls: 'sig-off', text: 'Offline' };
  if (server.latency === null) return { bars: 0, cls: 'sig-pending', text: '…' };
  const ms = Math.round(server.latency);
  if (ms < 80) return { bars: 4, cls: 'sig-good', text: `${ms} ms` };
  if (ms < 150) return { bars: 3, cls: 'sig-ok', text: `${ms} ms` };
  if (ms < 230) return { bars: 2, cls: 'sig-warn', text: `${ms} ms` };
  return { bars: 1, cls: 'sig-poor', text: `${ms} ms` };
}

function createSignalBars(bars: number, cls: string): HTMLElement {
  const wrap = document.createElement('span');
  wrap.className = `snake-signal ${cls}`;
  wrap.setAttribute('aria-hidden', 'true');
  for (let i = 1; i <= 4; i++) {
    const bar = document.createElement('i');
    if (i <= bars) bar.className = 'lit';
    wrap.append(bar);
  }
  return wrap;
}

function playerLabel(server: ServerEntry): string {
  if (server.online === false) return 'Offline';
  if (server.players !== null) return `${server.players} online`;
  if (server.online === true) return 'Online';
  return 'Checking…';
}

export function mountSnakeTool(controls: HTMLElement, output: HTMLElement): () => void {
  let selectedBg: BackgroundId = readSavedBackground();
  const initialBg = getBackground(selectedBg);

  controls.innerHTML = `
    <form id="snake-join" novalidate>
      <div class="snake-stage">
        <h2>Snakey</h2>
        <p>Gobble the dots. Grow big. Dodge snakes!</p>
        <div id="snake-lobby-best" class="snake-best-pill" hidden></div>
        <fieldset class="snake-look">
          <legend class="sr-only">Snake style</legend>
          <button type="button" aria-label="Previous style">‹</button>
          <canvas id="snake-preview" width="720" height="240" aria-label="Style preview"></canvas>
          <button type="button" aria-label="Next style">›</button>
          <output aria-live="polite"><strong></strong><span></span></output>
        </fieldset>
        <fieldset class="snake-bg-picker">
          <legend class="sr-only">Arena background</legend>
          <span class="snake-bg-label">Background · <b>${initialBg.name}</b></span>
          <div class="snake-bg-swatches">
            ${BACKGROUNDS.map(bg => `<button type="button" class="snake-bg-swatch" data-bg="${bg.id}" aria-label="${bg.name}" aria-pressed="${bg.id === selectedBg}" title="${bg.name}" style="--swatch:${bg.swatch};--accent:${bg.accent}"></button>`).join('')}
          </div>
        </fieldset>
      </div>
      <div class="snake-ready">
        <div class="snake-controls-bar">
          <div class="snake-ctrl-steer">
            <b>Steer</b>
            <span>Drag anywhere</span>
            <kbd>Arrows / WASD</kbd>
          </div>
          <div class="snake-ctrl-boost">
            <b>Boost</b>
            <span>Double-tap &amp; hold</span>
            <kbd>Click / Space</kbd>
          </div>
        </div>
        <label for="snake-name">Player name</label>
        <input id="snake-name" maxlength="20" pattern="[A-Za-z0-9]{1,20}" autocomplete="nickname" placeholder="Single word, letters &amp; numbers">
        <span id="snake-server-label" class="snake-field-label">Arena server</span>
        <button type="button" id="snake-server-btn" aria-labelledby="snake-server-label snake-server-btn" aria-haspopup="dialog">
          <span class="snake-server-btn-code"></span>
          <span class="snake-server-btn-main">
            <strong class="snake-server-btn-name"></strong>
            <small class="snake-server-btn-players"></small>
          </span>
          <span class="snake-server-btn-ping"></span>
          <span class="snake-server-chevron" aria-hidden="true">▾</span>
        </button>
        <button type="submit" class="snake-play snake-btn snake-btn-gold">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4Q5 1 8 3L21 11Q23 12 21 14L8 22Q5 24 5 20Z" fill="currentColor"/></svg>
          Play
        </button>
        <p id="snake-status" role="status"></p>
        <details id="snake-alltime-details" class="snake-guide">
          <summary>All-time ranking</summary>
          <div class="snake-alltime-drawer">
            <ol id="snake-lobby-ranking" class="snake-alltime-list"></ol>
            <p id="snake-lobby-ranking-note" class="snake-alltime-note">Only online matches are saved.</p>
          </div>
        </details>
        <details class="snake-guide">
          <summary>Power-ups &amp; tricks</summary>
          <div>
            <div class="snake-power-grid">
              ${POWERS.map(kind => {
                const { name, colour } = effects[kind];
                const hint = { vision: 'See farther', shield: 'Stay safe', giant: 'Grow huge', magnet: 'Pull dots closer' }[kind];
                return `<div class="snake-power-item"><i class="snake-orb-dot" style="--orb:${colour}" aria-hidden="true"></i><div><strong style="color:${colour}">${name}</strong><span>${hint}</span></div></div>`;
              }).join('')}
            </div>
            <div class="snake-rules">
              <p>Boost spends length. Glowing trails give 5× points.</p>
              <p>Go off one edge and pop out the other side.</p>
              <p>Playing with friends? Pick the same server.</p>
            </div>
          </div>
        </details>
      </div>
    </form>
    <dialog id="snake-server-dialog" aria-label="Choose server">
      <div class="snake-server-modal">
        <div class="snake-server-modal-head">
          <h3>Choose server</h3>
          <div class="snake-server-modal-actions">
            <button type="button" id="snake-server-refresh" aria-label="Refresh servers" title="Refresh servers">↻</button>
            <button type="button" id="snake-server-close" aria-label="Close server picker" title="Close">×</button>
          </div>
        </div>
        <div class="snake-server-grid" role="group" aria-label="Available servers"></div>
      </div>
    </dialog>`;
  output.innerHTML = `
    <dialog id="snake-game" aria-label="Snakey">
      <div class="snake-viewport">
      <canvas id="snake-canvas" tabindex="0" aria-label="Snakey arena"></canvas>
      <div class="snake-hud">
        <button type="button" id="snake-leave" class="snake-btn snake-btn-berry snake-btn-sm">LEAVE ARENA</button>
        <div id="snake-stats"></div>
        <div id="snake-effects"></div>
        <span id="snake-connection" role="status"></span>
      </div>
      <aside class="snake-ranking" aria-label="Live arena ranking">
        <strong>LIVE RANKING</strong>
        <span id="snake-count" class="block"></span>
        <ol id="snake-leaderboard" class="mt-1"></ol>
      </aside>
      <div id="snake-stick" hidden><span></span></div>
      <div id="snake-end" hidden role="dialog" aria-labelledby="snake-end-headline">
        <div class="snake-end-card">
          <span class="snake-end-eyebrow">Game over</span>
          <span id="snake-end-ribbon" class="snake-end-ribbon" hidden></span>
          <strong id="snake-end-headline" class="snake-end-headline">Nice run!</strong>
          <div class="snake-score-hero">
            <span class="snake-score-label">Final score</span>
            <p id="snake-result" class="snake-score-value">0</p>
          </div>
          <div class="snake-end-stats">
            <div id="snake-end-best-chip" class="snake-end-chip snake-chip-best">
              <span>Best</span>
              <strong id="snake-end-best">0</strong>
            </div>
            <div class="snake-end-chip snake-chip-rank">
              <span>Rank</span>
              <strong id="snake-end-rank">—</strong>
            </div>
            <div class="snake-end-chip snake-chip-length">
              <span>Length</span>
              <strong id="snake-end-length">0</strong>
            </div>
          </div>
          <p id="snake-end-motivation" class="snake-end-motivation"></p>
          <section class="snake-alltime-box" aria-label="All-time ranking">
            <div class="snake-alltime-head">
              <strong>ALL-TIME TOP</strong>
              <span id="snake-alltime-status" class="snake-alltime-badge"></span>
            </div>
            <ol id="snake-alltime-board" class="snake-alltime-list"></ol>
            <p id="snake-alltime-note" class="snake-alltime-note" hidden></p>
          </section>
          <button type="button" id="snake-respawn" class="snake-btn snake-btn-gold snake-end-cta">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4Q5 1 8 3L21 11Q23 12 21 14L8 22Q5 24 5 20Z" fill="currentColor"/></svg>
            PLAY AGAIN
          </button>
        </div>
      </div>
      <div id="snake-disconnect" hidden role="alertdialog" aria-labelledby="snake-disconnect-title">
        <div class="snake-disconnect-card">
          <strong id="snake-disconnect-title">Disconnected</strong>
          <p id="snake-disconnect-msg">Check your signal, then try reconnecting or continue offline.</p>
          <div class="snake-disconnect-actions">
            <button type="button" id="snake-retry" class="snake-btn snake-btn-gold">RETRY</button>
            <button type="button" id="snake-offline" class="snake-btn snake-btn-mint">CONTINUE OFFLINE</button>
          </div>
        </div>
      </div>
      </div>
    </dialog>`;

  const form = controls.querySelector<HTMLFormElement>('#snake-join')!;
  const picker = form.querySelector<HTMLFieldSetElement>('.snake-look')!;
  const sample = picker.querySelector('canvas')!;
  const preview = createRenderer(sample);
  preview.setBackground(selectedBg);
  const [prev, next] = picker.querySelectorAll('button');
  let selected = 0;
  function choose(step: number) {
    selected = (selected + step + suits.length) % suits.length;
    const style = suits[selected];
    picker.style.setProperty('--suit', style.colour);
    picker.querySelector('strong')!.textContent = style.name;
    picker.querySelector('span')!.textContent = String(selected + 1).padStart(2, '0') + ' / ' + suits.length;
    preview.preview(selected, performance.now());
  }
  choose(0);
  prev.onclick = () => choose(-1);
  next.onclick = () => choose(1);
  picker.onkeydown = event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    choose(event.key === 'ArrowLeft' ? -1 : 1);
  };
  let startX = 0;
  sample.onpointerdown = e => { startX = e.clientX; sample.setPointerCapture(e.pointerId); };
  sample.onpointerup = e => {
    if (Math.abs(e.clientX - startX) > 28) choose(e.clientX < startX ? 1 : -1);
  };

  const name = controls.querySelector<HTMLInputElement>('#snake-name')!;
  const serverBtn = controls.querySelector<HTMLButtonElement>('#snake-server-btn')!;
  const serverDialog = controls.querySelector<HTMLDialogElement>('#snake-server-dialog')!;
  const serverGrid = serverDialog.querySelector<HTMLElement>('.snake-server-grid')!;
  const serverRefresh = serverDialog.querySelector<HTMLButtonElement>('#snake-server-refresh')!;
  const serverClose = serverDialog.querySelector<HTMLButtonElement>('#snake-server-close')!;
  const bgLabelName = controls.querySelector<HTMLElement>('.snake-bg-label b')!;
  const bgButtons = [...controls.querySelectorAll<HTMLButtonElement>('.snake-bg-swatch')];
  const leave = output.querySelector<HTMLButtonElement>('#snake-leave')!;
  const status = controls.querySelector<HTMLElement>('#snake-status')!;
  const canvas = output.querySelector<HTMLCanvasElement>('#snake-canvas')!;
  const render = createRenderer(canvas);
  render.setBackground(selectedBg);
  const game = output.querySelector<HTMLDialogElement>('#snake-game')!;

  function applyBackground(id: BackgroundId) {
    selectedBg = getBackground(id).id;
    const bg = getBackground(selectedBg);
    bgLabelName.textContent = bg.name;
    for (const btn of bgButtons) {
      btn.setAttribute('aria-pressed', String(btn.dataset.bg === selectedBg));
    }
    preview.setBackground(selectedBg);
    render.setBackground(selectedBg);
    saveBackground(selectedBg);
    preview.preview(selected, performance.now());
  }
  for (const btn of bgButtons) {
    btn.onclick = () => applyBackground(getBackground(btn.dataset.bg).id);
  }

  const knownRegion = detectRegionFromHost(location.host);
  const productionHost = location.hostname === 'tools.justanother.engineer' || knownRegion !== 'local';
  const servers: ServerEntry[] = productionHost
    ? resolveRegionNodes({ currentOrigin: location.origin })
      .filter((node): node is typeof node & { url: string } => Boolean(node.url))
      .map(node => ({
        id: node.id,
        code: node.shortCode,
        label: node.label,
        city: node.city,
        url: node.url,
        latency: null,
        players: null,
        online: null,
      }))
    : [{
        id: 'local',
        code: 'LOC',
        label: 'Local / preview',
        city: 'Local',
        url: location.origin,
        latency: null,
        players: null,
        online: null,
      }];

  const defaultRegionId = knownRegion === 'local' ? 'eu-central-1' : knownRegion;
  let selectedServerId = servers.find(s => s.id === defaultRegionId)?.id ?? servers[0].id;
  let userPickedServer = false;
  let probeController: AbortController | null = null;
  let secondProbeTimer = 0;

  function activeServer(): ServerEntry {
    return servers.find(s => s.id === selectedServerId) ?? servers[0];
  }

  function renderServerUi() {
    const current = activeServer();
    const currentTier = signalTier(current);
    serverBtn.querySelector('.snake-server-btn-code')!.textContent = current.code;
    serverBtn.querySelector('.snake-server-btn-name')!.textContent = current.label;
    serverBtn.querySelector('.snake-server-btn-players')!.textContent = playerLabel(current);
    const pingSlot = serverBtn.querySelector('.snake-server-btn-ping')!;
    pingSlot.replaceChildren(createSignalBars(currentTier.bars, currentTier.cls), Object.assign(document.createElement('span'), { textContent: currentTier.text }));
    serverBtn.classList.toggle('is-offline', current.online === false);

    const sorted = [...servers].sort((a, b) => {
      const rank = (s: ServerEntry) => (s.online === true ? 0 : s.online === null ? 1 : 2);
      const diff = rank(a) - rank(b);
      if (diff !== 0) return diff;
      const latA = a.latency ?? Number.POSITIVE_INFINITY;
      const latB = b.latency ?? Number.POSITIVE_INFINITY;
      return latA - latB;
    });

    serverGrid.replaceChildren();
    for (const s of sorted) {
      const tier = signalTier(s);
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'snake-server-tile';
      if (s.id === selectedServerId) tile.classList.add('selected');
      if (s.online === false) tile.classList.add('offline');
      tile.setAttribute('aria-pressed', String(s.id === selectedServerId));

      const top = document.createElement('div');
      top.className = 'snake-tile-top';
      const code = document.createElement('strong');
      code.textContent = s.code;
      const signalWrap = document.createElement('span');
      signalWrap.className = 'snake-tile-sig';
      signalWrap.append(createSignalBars(tier.bars, tier.cls));
      top.append(code, signalWrap);

      const label = document.createElement('div');
      label.className = 'snake-tile-city';
      label.textContent = s.label;

      const bottom = document.createElement('div');
      bottom.className = 'snake-tile-bottom';
      const playersPill = document.createElement('span');
      playersPill.className = 'snake-tile-players';
      const dotEl = document.createElement('i');
      dotEl.className = s.online === true ? 'online' : s.online === false ? 'off' : 'pending';
      dotEl.setAttribute('aria-hidden', 'true');
      playersPill.append(dotEl, playerLabel(s));

      const ms = document.createElement('span');
      ms.className = `snake-tile-ms ${tier.cls}`;
      ms.textContent = tier.text;
      bottom.append(playersPill, ms);

      tile.append(top, label, bottom);
      tile.onclick = () => {
        selectedServerId = s.id;
        userPickedServer = true;
        renderServerUi();
        void refreshAllTimeLeaderboard();
        serverDialog.close();
      };
      serverGrid.append(tile);
    }
  }

  let allTimeEntries: LeaderboardEntry[] = [];
  let allTimeUnavailable = false;
  let allTimeController: AbortController | null = null;
  let allTimeRetryTimer = 0;

  function renderAllTimeList(listEl: HTMLOListElement, entries: LeaderboardEntry[], maxRows: number, highlightName: string) {
    listEl.replaceChildren();
    const matchKey = highlightName.trim().toLowerCase();
    for (const [idx, entry] of entries.slice(0, maxRows).entries()) {
      const li = document.createElement('li');
      if (matchKey && entry.name.toLowerCase() === matchKey) li.classList.add('self');
      const pos = document.createElement('small');
      pos.textContent = String(idx + 1).padStart(2, '0');
      const label = document.createElement('span');
      label.className = 'truncate';
      label.textContent = entry.name;
      const pts = document.createElement('b');
      pts.textContent = String(entry.score);
      li.append(pos, label, pts);
      listEl.append(li);
    }
  }

  function renderAllTimeUi() {
    const lobbyList = controls.querySelector<HTMLOListElement>('#snake-lobby-ranking');
    const lobbyNote = controls.querySelector<HTMLElement>('#snake-lobby-ranking-note');
    if (lobbyList && lobbyNote) {
      renderAllTimeList(lobbyList, allTimeEntries, 10, name.value);
      if (allTimeUnavailable) {
        lobbyNote.textContent = 'All-time ranking is unavailable right now.';
      } else if (allTimeEntries.length === 0) {
        lobbyNote.textContent = 'No online scores saved yet — be the first!';
      } else {
        lobbyNote.textContent = 'Only online matches are saved.';
      }
    }

    const endList = output.querySelector<HTMLOListElement>('#snake-alltime-board');
    const endStatus = output.querySelector<HTMLElement>('#snake-alltime-status');
    const endNote = output.querySelector<HTMLElement>('#snake-alltime-note');
    if (endList && endStatus && endNote) {
      renderAllTimeList(endList, allTimeEntries, 5, nickname);
      endStatus.classList.remove('is-online', 'is-offline');
      if (playMode === 'offline') {
        endStatus.textContent = 'Offline · Not saved';
        endStatus.classList.add('is-offline');
        endNote.textContent = 'Offline run — play online to save scores to the ranking.';
        endNote.hidden = false;
      } else if (allTimeUnavailable) {
        endStatus.textContent = 'Unavailable';
        endNote.textContent = 'Ranking could not be loaded right now.';
        endNote.hidden = false;
      } else {
        endStatus.textContent = 'Online · Saved';
        endStatus.classList.add('is-online');
        endNote.textContent = allTimeEntries.length === 0 ? 'No online scores saved yet — be the first!' : '';
        endNote.hidden = allTimeEntries.length > 0;
      }
    }
  }

  async function refreshAllTimeLeaderboard() {
    allTimeController?.abort();
    const controller = new AbortController();
    allTimeController = controller;
    try {
      const target = new URL('/api/snake/leaderboard?limit=10', activeServer().url).toString();
      const timeout = AbortSignal.timeout(PROBE_TIMEOUT_MS);
      const combined = typeof AbortSignal.any === 'function' ? AbortSignal.any([controller.signal, timeout]) : controller.signal;
      const res = await fetch(target, { signal: combined, cache: 'no-store' });
      if (controller.signal.aborted) return;
      if (!res.ok) {
        allTimeUnavailable = true;
        renderAllTimeUi();
        return;
      }
      const data = (await res.json()) as { entries?: unknown };
      if (controller.signal.aborted) return;
      const list = Array.isArray(data.entries) ? data.entries : [];
      allTimeEntries = list.filter((item): item is LeaderboardEntry => (
        Boolean(item) && typeof item === 'object'
        && typeof (item as LeaderboardEntry).name === 'string'
        && typeof (item as LeaderboardEntry).score === 'number'
      ));
      allTimeUnavailable = false;
      renderAllTimeUi();
    } catch {
      if (controller.signal.aborted) return;
      allTimeUnavailable = true;
      renderAllTimeUi();
    }
  }

  async function measureServer(server: ServerEntry, signal: AbortSignal): Promise<{ online: boolean; latency: number | null; players: number | null }> {
    const fetchWithTimeout = async (path: string) => {
      const target = new URL(path, server.url).toString();
      const timeout = AbortSignal.timeout(PROBE_TIMEOUT_MS);
      const combined = typeof AbortSignal.any === 'function' ? AbortSignal.any([signal, timeout]) : signal;
      const started = performance.now();
      const res = await fetch(target, { signal: combined, cache: 'no-store' });
      const elapsed = Math.max(1, performance.now() - started);
      return { res, elapsed };
    };

    try {
      const { res, elapsed } = await fetchWithTimeout('/api/snake/status');
      if (res.status === 404) {
        const ping = await fetchWithTimeout('/api/ping');
        if (!ping.res.ok) return { online: false, latency: null, players: null };
        return { online: true, latency: ping.elapsed, players: null };
      }
      if (!res.ok) return { online: false, latency: null, players: null };
      const body = (await res.json()) as { players?: unknown };
      const players = typeof body.players === 'number' && Number.isFinite(body.players) && body.players >= 0 ? Math.floor(body.players) : null;
      return { online: true, latency: elapsed, players };
    } catch {
      return { online: false, latency: null, players: null };
    }
  }

  function autoPickBestServer() {
    if (userPickedServer) return;
    let best: ServerEntry | undefined;
    for (const s of servers) {
      if (s.online !== true || s.latency === null) continue;
      if (!best || (best.latency ?? Infinity) > s.latency) best = s;
    }
    if (best) selectedServerId = best.id;
  }

  function probeServers() {
    probeController?.abort();
    clearTimeout(secondProbeTimer);
    const controller = new AbortController();
    probeController = controller;
    serverRefresh.disabled = true;

    const runPass = async (keepBestRtt: boolean) => {
      await Promise.all(
        servers.map(async server => {
          const result = await measureServer(server, controller.signal);
          if (controller.signal.aborted) return;
          server.online = result.online;
          if (result.online && result.latency !== null) {
            server.latency = keepBestRtt && server.latency !== null ? Math.min(server.latency, result.latency) : result.latency;
          } else if (!keepBestRtt || server.latency === null) {
            server.latency = null;
          }
          if (result.players !== null || !keepBestRtt) server.players = result.players;
          autoPickBestServer();
          renderServerUi();
        }),
      );
    };

    void runPass(false).then(() => {
      if (controller.signal.aborted) return;
      void refreshAllTimeLeaderboard();
      secondProbeTimer = window.setTimeout(() => {
        if (controller.signal.aborted) return;
        void runPass(true).finally(() => {
          if (!controller.signal.aborted) serverRefresh.disabled = false;
        });
      }, 120);
    });
  }

  renderServerUi();
  probeServers();
  void refreshAllTimeLeaderboard();

  serverBtn.onclick = () => {
    if (serverBtn.disabled) return;
    renderServerUi();
    serverDialog.showModal();
  };
  serverClose.onclick = () => serverDialog.close();
  serverRefresh.onclick = () => probeServers();
  serverDialog.onclick = event => {
    if (event.target === serverDialog) serverDialog.close();
  };

  // Pages embeds the entire document beneath a fixed 64px navigation bar.
  const viewport = game.querySelector<HTMLElement>('.snake-viewport')!;
  const observer = window.parent === window ? null : new IntersectionObserver(([entry]) => {
    const { top, height } = entry.intersectionRect;
    if (!height) return;
    const inset = top > 0 ? 64 : 0;
    viewport.style.top = top + inset + 'px';
    viewport.style.height = Math.max(1, height - inset) + 'px';
  }, { threshold: Array.from({ length: 101 }, (_, i) => i / 100) });
  const animation = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 :
    window.setInterval(() => { if (!game.open && !document.hidden) preview.preview(selected, performance.now()); }, 40);
  const board = output.querySelector<HTMLOListElement>('#snake-leaderboard')!;
  const count = output.querySelector<HTMLElement>('#snake-count')!;
  const timers = output.querySelector<HTMLElement>('#snake-effects')!;
  const badges = POWERS.map(kind => {
    const badge = document.createElement('div');
    badge.style.color = effects[kind].colour;
    timers.append(badge);
    return { badge, kind };
  });
  const spawnBadge = document.createElement('div');
  spawnBadge.style.color = '#79f8ff';
  timers.append(spawnBadge);
  const stats = output.querySelector<HTMLElement>('#snake-stats')!;
  const connection = output.querySelector<HTMLElement>('#snake-connection')!;
  const lobbyBest = controls.querySelector<HTMLElement>('#snake-lobby-best')!;
  const end = output.querySelector<HTMLElement>('#snake-end')!;
  const endCard = end.querySelector<HTMLElement>('.snake-end-card')!;
  const endRibbon = output.querySelector<HTMLElement>('#snake-end-ribbon')!;
  const endHeadline = output.querySelector<HTMLElement>('#snake-end-headline')!;
  const result = output.querySelector<HTMLElement>('#snake-result')!;
  const endBestChip = output.querySelector<HTMLElement>('#snake-end-best-chip')!;
  const endBest = output.querySelector<HTMLElement>('#snake-end-best')!;
  const endRank = output.querySelector<HTMLElement>('#snake-end-rank')!;
  const endLength = output.querySelector<HTMLElement>('#snake-end-length')!;
  const endMotivation = output.querySelector<HTMLElement>('#snake-end-motivation')!;
  const respawn = output.querySelector<HTMLButtonElement>('#snake-respawn')!;
  const disconnectEl = output.querySelector<HTMLElement>('#snake-disconnect')!;
  const disconnectTitle = output.querySelector<HTMLElement>('#snake-disconnect-title')!;
  const disconnectMsg = output.querySelector<HTMLElement>('#snake-disconnect-msg')!;
  const retryBtn = output.querySelector<HTMLButtonElement>('#snake-retry')!;
  const offlineBtn = output.querySelector<HTMLButtonElement>('#snake-offline')!;
  const stick = output.querySelector<HTMLElement>('#snake-stick')!;
  const knob = stick.querySelector('span')!;
  let trails = new Map<string, Snake>();
  let socket: WebSocket | null = null;
  let food: GameState['food'] = [];
  let playerId = '', nickname = '', lastRanking = '';
  let timer = 0, offlineTimer = 0, connectTimeout = 0, angle = 0;
  let alive = false, boosting = false;
  let bestScore = readBestScore();
  let runRank = 0, runTotal = 0, runLength = 0, bestRankInRun = Infinity;
  let celebratedDeath = false;
  let playMode: 'idle' | 'connecting' | 'online' | 'offline' | 'disconnected' = 'idle';
  let hasJoinedOnline = false;
  let lastOnlinePlayer: Snake | null = null;
  let offlineGame: SnakeGame | null = null;
  let keyBoosting = false, mouseBoosting = false;
  let doubleTapBoostId: number | null = null;
  let lastTapTime = 0;
  const secondaryPointers = new Set<number>();
  let origin: { x: number; y: number; id: number } | undefined;

  function renderLobbyBest() {
    if (bestScore > 0) {
      lobbyBest.textContent = `BEST · ${bestScore}`;
      lobbyBest.hidden = false;
    } else {
      lobbyBest.hidden = true;
    }
  }
  renderLobbyBest();

  function renderGameOverCelebration(me: Snake) {
    const prevBest = bestScore;
    const isNewBest = me.score > prevBest && me.score > 0;
    if (isNewBest) {
      bestScore = me.score;
      saveBestScore(bestScore);
      renderLobbyBest();
    }
    result.textContent = String(me.score);
    endBest.textContent = String(bestScore);
    endRank.textContent = runRank > 0 ? `#${runRank} / ${runTotal}` : '—';
    endLength.textContent = String(runLength || me.length || me.body.length);
    endCard.classList.toggle('is-record', isNewBest);
    endBestChip.classList.toggle('is-record', isNewBest);

    if (isNewBest) {
      endRibbon.textContent = 'NEW HIGH SCORE!';
      endRibbon.hidden = false;
      endHeadline.textContent = 'AWESOME!';
      endMotivation.textContent = prevBest > 0
        ? `You beat your old record of ${prevBest}!`
        : 'Your first high score is on the board — keep climbing!';
    } else if (bestRankInRun === 1 && me.score > 0) {
      endRibbon.textContent = 'ARENA #1!';
      endRibbon.hidden = false;
      endHeadline.textContent = 'TOP SNAKE!';
      endMotivation.textContent = 'You claimed #1 in the arena — ready for a rematch?';
    } else if (bestScore > 0 && me.score > 0 && me.score >= Math.ceil(bestScore * 0.75)) {
      endRibbon.hidden = true;
      endHeadline.textContent = 'SO CLOSE!';
      endMotivation.textContent = `Only ${bestScore - me.score} more to beat your best of ${bestScore}!`;
    } else if (me.score >= 40) {
      endRibbon.hidden = true;
      endHeadline.textContent = 'GREAT RUN!';
      endMotivation.textContent = bestScore > me.score
        ? `Can you beat your best of ${bestScore} next round?`
        : 'Jump back in and grow even bigger!';
    } else {
      endRibbon.hidden = true;
      endHeadline.textContent = 'NICE TRY!';
      endMotivation.textContent = bestScore > me.score
        ? `Your best is ${bestScore} — one more round to beat it!`
        : 'Gobble those glowing trails and climb the board!';
    }
    renderAllTimeUi();
    clearTimeout(allTimeRetryTimer);
    if (playMode === 'online') {
      void refreshAllTimeLeaderboard();
      if (me.score > 0) {
        allTimeRetryTimer = window.setTimeout(() => {
          void refreshAllTimeLeaderboard();
        }, 350);
      }
    }
  }

  function setConnectionBadge(state: 'idle' | 'connecting' | 'retrying' | 'online' | 'offline' | 'disconnected') {
    connection.classList.remove('is-online', 'is-offline', 'is-disconnected');
    switch (state) {
      case 'idle': connection.textContent = ''; break;
      case 'connecting': connection.textContent = 'Connecting…'; break;
      case 'retrying': connection.textContent = 'Retrying…'; break;
      case 'online': connection.textContent = 'Playing online'; connection.classList.add('is-online'); break;
      case 'offline': connection.textContent = 'Playing offline'; connection.classList.add('is-offline'); break;
      case 'disconnected': connection.textContent = 'Disconnected'; connection.classList.add('is-disconnected'); break;
    }
  }

  function syncBoost() {
    boosting = keyBoosting || mouseBoosting || doubleTapBoostId !== null || secondaryPointers.size > 0;
    stick.classList.toggle('boosting', boosting);
  }

  function resetInput() {
    keyBoosting = false;
    mouseBoosting = false;
    doubleTapBoostId = null;
    lastTapTime = 0;
    secondaryPointers.clear();
    origin = undefined;
    stick.hidden = true;
    syncBoost();
  }

  function update(state: GameState) {
    const me = state.players.find(p => p.id === playerId);
    if (!me) return;
    if (playMode === 'online' && me.alive) {
      lastOnlinePlayer = {
        ...me,
        powers: { ...me.powers },
        body: me.body.map(([x, y]) => [x, y] as [number, number]),
      };
    }
    const ranked = state.players.filter(p => p.alive).sort((a, b) => b.score - a.score);
    if (alive !== me.alive) {
      resetInput();
      angle = me.angle;
      alive = me.alive;
      if (alive) {
        runRank = 0;
        runTotal = 0;
        runLength = 0;
        bestRankInRun = Infinity;
        celebratedDeath = false;
        canvas.focus();
      }
    }
    if (me.alive) {
      runRank = ranked.indexOf(me) + 1;
      runTotal = ranked.length;
      runLength = me.length ?? me.body.length;
      if (runRank > 0 && runRank < bestRankInRun) bestRankInRun = runRank;
      end.hidden = true;
    } else if (disconnectEl.hidden) {
      if (!celebratedDeath) {
        celebratedDeath = true;
        renderGameOverCelebration(me);
      }
      end.hidden = false;
    } else {
      end.hidden = true;
    }
    if (origin) stick.classList.toggle('boosting', Boolean(me.boosting || boosting));
    const humans = state.players.filter(p => !p.bot).length;
    const bots = state.players.length - humans;
    stats.textContent = alive ? `Score ${me.score} · Rank ${ranked.indexOf(me) + 1}/${ranked.length}\nLength ${me.length ?? me.body.length}` : `Score ${me.score}`;
    stats.style.color = me.colour;
    for (const { badge, kind } of badges) {
      const remaining = alive && me.powers?.[kind];
      const label = remaining ? `${effects[kind].name} ${Math.ceil(remaining * TICK_MS / 1000)}s` : '';
      if (badge.textContent !== label) badge.textContent = label;
    }
    const spawnRemaining = alive ? (me.spawning ?? 0) : 0;
    const spawnLabel = spawnRemaining > 0 ? `Spawn Safe ${Math.ceil(spawnRemaining * TICK_MS / 1000)}s` : '';
    if (spawnBadge.textContent !== spawnLabel) spawnBadge.textContent = spawnLabel;
    render.update(state, playerId);
    const boardPlayers = state.players
      .filter(p => p.alive || p.id === playerId)
      .sort((a, b) => b.score - a.score || Number(b.alive) - Number(a.alive));
    const top = boardPlayers.slice(0, 5);
    if (!top.includes(me)) top.push(me);
    const ranking = JSON.stringify(top.map(p => [p.id, p.score, boardPlayers.indexOf(p), p === me]));
    count.textContent = `${humans} ${humans === 1 ? 'player' : 'players'} · ${bots} ${bots === 1 ? 'bot' : 'bots'}`;
    if (ranking === lastRanking) return;
    lastRanking = ranking;
    board.replaceChildren();
    for (const p of top) {
      const row = document.createElement('li');
      const label = document.createElement('span');
      label.className = 'truncate';
      label.textContent = p.name + (p.bot ? ' [BOT]' : p.id === playerId ? ' (you)' : '');
      label.style.color = p.colour;
      const position = document.createElement('small');
      position.textContent = String(boardPlayers.indexOf(p) + 1).padStart(2, '0');
      row.classList.toggle('self', p === me);
      row.append(position, label, String(p.score));
      board.append(row);
    }
  }

  function showDisconnect(isRetry: boolean) {
    playMode = 'disconnected';
    alive = false;
    resetInput();
    end.hidden = true;
    setConnectionBadge('disconnected');
    retryBtn.disabled = false;
    retryBtn.textContent = 'RETRY';
    if (isRetry) {
      disconnectTitle.textContent = 'Still Disconnected';
      disconnectMsg.textContent = 'The server is still unreachable. Check your signal and try again, or play offline.';
      offlineBtn.textContent = 'PLAY OFFLINE';
    } else if (hasJoinedOnline) {
      disconnectTitle.textContent = 'Disconnected';
      disconnectMsg.textContent = 'Check your signal, then try reconnecting or continue offline.';
      offlineBtn.textContent = 'CONTINUE OFFLINE';
    } else {
      disconnectTitle.textContent = 'Disconnected';
      disconnectMsg.textContent = 'Could not reach the server. Check your signal and try again, or play offline.';
      offlineBtn.textContent = 'PLAY OFFLINE';
    }
    disconnectEl.hidden = false;
  }

  function startOffline() {
    clearTimeout(connectTimeout);
    connectTimeout = 0;
    clearInterval(timer);
    timer = 0;
    clearInterval(offlineTimer);
    const current = socket;
    socket = null;
    current?.close();

    playMode = 'offline';
    disconnectEl.hidden = true;
    end.hidden = true;
    celebratedDeath = false;
    trails.clear();
    lastRanking = '';
    setConnectionBadge('offline');

    const localGame = new SnakeGame();
    offlineGame = localGame;
    playerId = 'local-player';
    const restored = lastOnlinePlayer ? localGame.continueOffline(playerId, lastOnlinePlayer) : false;
    if (!restored) localGame.join(playerId, nickname, false, selected);
    localGame.addBots();
    update(localGame.snapshot());

    offlineTimer = window.setInterval(() => {
      if (!offlineGame || playMode !== 'offline') return;
      offlineGame.turn(playerId, angle, boosting);
      offlineGame.tick();
      update(offlineGame.snapshot());
    }, TICK_MS);
  }

  function exit() {
    clearTimeout(connectTimeout);
    connectTimeout = 0;
    clearInterval(timer);
    timer = 0;
    clearInterval(offlineTimer);
    offlineTimer = 0;
    const current = socket;
    socket = null;
    current?.close();
    offlineGame = null;
    lastOnlinePlayer = null;
    hasJoinedOnline = false;
    playMode = 'idle';
    nickname = playerId = lastRanking = '';
    alive = false;
    runRank = runTotal = runLength = 0;
    bestRankInRun = Infinity;
    celebratedDeath = false;
    resetInput();
    trails.clear();
    render.stop();
    observer?.disconnect();
    if (serverDialog.open) serverDialog.close();
    game.close();
    name.disabled = serverBtn.disabled = form.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled = false;
    board.replaceChildren();
    for (const { badge } of badges) badge.textContent = '';
    spawnBadge.textContent = '';
    setConnectionBadge('idle');
    renderLobbyBest();
    clearTimeout(allTimeRetryTimer);
    allTimeRetryTimer = 0;
    void refreshAllTimeLeaderboard();
    stats.textContent = count.textContent = '';
    retryBtn.disabled = false;
    retryBtn.textContent = 'RETRY';
    disconnectEl.hidden = true;
    end.hidden = true;
  }

  function connect(isRetry = false) {
    clearTimeout(connectTimeout);
    connectTimeout = 0;
    clearInterval(offlineTimer);
    offlineTimer = 0;
    offlineGame = null;
    const previousSocket = socket;
    socket = null;
    previousSocket?.close();

    playMode = 'connecting';
    setConnectionBadge(isRetry ? 'retrying' : 'connecting');
    retryBtn.disabled = true;
    retryBtn.textContent = 'RETRYING…';

    const url = new URL('/ws/snake', activeServer().url);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    let current: WebSocket;
    try {
      current = new WebSocket(url);
    } catch {
      showDisconnect(isRetry);
      return;
    }
    socket = current;
    let joinedThisSocket = false;
    connectTimeout = window.setTimeout(() => {
      if (socket === current && !joinedThisSocket) current.close();
    }, CONNECT_TIMEOUT_MS);

    current.onopen = () => {
      if (socket !== current) return;
      current.send(JSON.stringify({ type: 'join', name: nickname, look: selected }));
    };
    current.onmessage = event => {
      if (socket !== current) return;
      let data;
      try { data = JSON.parse(String(event.data)); } catch { return; }
      if (data.type === 'joined') {
        joinedThisSocket = true;
        clearTimeout(connectTimeout);
        connectTimeout = 0;
        hasJoinedOnline = true;
        playMode = 'online';
        playerId = data.id;
        disconnectEl.hidden = true;
        retryBtn.disabled = false;
        retryBtn.textContent = 'RETRY';
        setConnectionBadge('online');
      } else if (data.type === 'state') {
        if (data.food) food = data.food;
        const players = data.players.map((p: Snake) => restoreTrail(p, trails.get(p.id)));
        trails = new Map(players.map((p: Snake) => [p.id, p]));
        update({ ...data, players, food });
      } else if (data.type === 'error') {
        exit();
        status.textContent = data.message;
      }
    };
    current.onclose = () => {
      if (socket !== current || playMode === 'offline' || playMode === 'idle') return;
      clearTimeout(connectTimeout);
      connectTimeout = 0;
      socket = null;
      showDisconnect(isRetry);
    };
  }

  function handleBrowserOffline() {
    if ((playMode === 'online' || playMode === 'connecting') && socket) {
      socket.close();
    }
  }

  name.addEventListener('input', () => {
    if (status.textContent) status.textContent = '';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (playMode !== 'idle') return;
    if (!name.value.trim()) {
      nickname = 'Guest' + Math.floor(1000 + Math.random() * 9000);
    } else {
      const validated = validateSnakeName(name.value);
      if (!validated.ok) {
        status.textContent = validated.message;
        name.focus();
        return;
      }
      nickname = validated.name;
    }
    status.textContent = '';
    if (serverDialog.open) serverDialog.close();
    name.disabled = serverBtn.disabled = form.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled = true;
    game.showModal();
    observer?.observe(game);
    hasJoinedOnline = false;
    lastOnlinePlayer = null;
    connect(false);
    // Repeat the latest intent so a rate-limited packet cannot leave boost latched.
    timer = window.setInterval(() => {
      if (playMode === 'online' && alive && socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'turn', angle, boost: boosting }));
      }
    }, TICK_MS);
  });
  retryBtn.onclick = () => connect(true);
  offlineBtn.onclick = () => startOffline();
  leave.onclick = exit;
  game.oncancel = exit;
  respawn.onclick = () => {
    if (playMode === 'offline' && offlineGame) {
      offlineGame.respawn(playerId);
      update(offlineGame.snapshot());
      return;
    }
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'respawn' }));
  };
  game.onkeydown = event => {
    if (event.key === 'Escape') { event.preventDefault(); exit(); return; }
    if (!alive) return;
    const directions = new Map([['ArrowUp', -Math.PI / 2], ['w', -Math.PI / 2], ['ArrowDown', Math.PI / 2],
      ['s', Math.PI / 2], ['ArrowLeft', Math.PI], ['a', Math.PI], ['ArrowRight', 0], ['d', 0]]);
    const direction = directions.get(event.key);
    if (direction !== undefined) { event.preventDefault(); angle = direction; }
    if (event.code === 'Space' && event.target !== leave) { event.preventDefault(); keyBoosting = true; syncBoost(); }
  };
  game.onkeyup = event => {
    if (event.code === 'Space') { keyBoosting = false; syncBoost(); }
  };
  const releasePointer = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') mouseBoosting = false;
    if (doubleTapBoostId === event.pointerId) doubleTapBoostId = null;
    secondaryPointers.delete(event.pointerId);
    if (origin?.id === event.pointerId) {
      origin = undefined;
      stick.hidden = true;
    }
    syncBoost();
  };
  canvas.onpointerdown = event => {
    canvas.setPointerCapture(event.pointerId);
    if (event.pointerType === 'mouse') { mouseBoosting = true; syncBoost(); return; }
    if (!origin) {
      const now = performance.now();
      if (now - lastTapTime <= DOUBLE_TAP_MS) {
        doubleTapBoostId = event.pointerId;
        lastTapTime = 0;
      } else {
        lastTapTime = now;
      }
      origin = { x: event.clientX, y: event.clientY, id: event.pointerId };
      stick.hidden = false;
      stick.style.left = origin.x + 'px';
      stick.style.top = origin.y - canvas.getBoundingClientRect().top + 'px';
      knob.style.transform = '';
      syncBoost();
      return;
    }
    if (origin.id !== event.pointerId) {
      secondaryPointers.add(event.pointerId);
      syncBoost();
    }
  };
  canvas.onpointermove = event => {
    if (event.pointerType !== 'mouse' && origin?.id !== event.pointerId) return;
    const x = event.clientX - (origin?.x ?? canvas.clientWidth / 2);
    const y = event.clientY - (origin?.y ?? canvas.getBoundingClientRect().top + canvas.clientHeight / 2);
    const distance = Math.hypot(x, y);
    if (distance < 4) return;
    angle = Math.atan2(y, x);
    const scale = Math.min(1, 34 / distance);
    knob.style.transform = `translate(${x * scale}px, ${y * scale}px)`;
  };
  canvas.onpointerup = releasePointer;
  canvas.onpointercancel = releasePointer;
  canvas.onlostpointercapture = releasePointer;
  window.addEventListener('blur', resetInput);
  window.addEventListener('offline', handleBrowserOffline);
  return () => {
    probeController?.abort();
    allTimeController?.abort();
    clearTimeout(secondProbeTimer);
    clearTimeout(allTimeRetryTimer);
    clearInterval(animation);
    exit();
    window.removeEventListener('blur', resetInput);
    window.removeEventListener('offline', handleBrowserOffline);
  };
}
