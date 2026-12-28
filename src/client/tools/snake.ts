import { suits } from '../../shared/snake-styles.ts';
import { restoreTrail, type Snake, POWERS, TICK_MS, type GameState, type Timers } from '../../shared/snake.ts';
import { SnakeGame } from '../../shared/snake-engine.ts';
import { validateSnakeName } from '../../shared/snake-name.ts';
import { BACKGROUNDS, DEFAULT_BACKGROUND_ID, getBackground, type BackgroundId } from './snake-backgrounds.ts';
import { effects, createRenderer } from './snake-render.ts';
import { createSnakeAudio } from './snake-audio.ts';
import { createServerPicker } from './snake-servers.ts';
import { createLeaderboardController } from './snake-leaderboard.ts';
import { createSnakeInput } from './snake-input.ts';

const BG_STORAGE_KEY = 'snakey-bg';
const BEST_STORAGE_KEY = 'snakey-best';
const CONNECT_TIMEOUT_MS = 5000;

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

export function mountSnakeTool(controls: HTMLElement, output: HTMLElement): () => void {
  let selectedBg: BackgroundId = readSavedBackground();
  const initialBg = getBackground(selectedBg);
  const audio = createSnakeAudio();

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
        <section id="snake-last-run" class="snake-last-run" hidden role="status" aria-live="polite" aria-label="Last run summary">
          <div class="snake-last-run-head">
            <strong id="snake-last-run-title">LAST RUN</strong>
            <span id="snake-last-run-badge" class="snake-alltime-badge"></span>
          </div>
          <div class="snake-last-run-body">
            <div class="snake-last-run-score">
              <span>Score</span>
              <strong id="snake-last-run-score">0</strong>
            </div>
            <div class="snake-last-run-meta">
              <span id="snake-last-run-best"></span>
              <span id="snake-last-run-rank"></span>
              <span id="snake-last-run-length"></span>
            </div>
          </div>
        </section>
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
        <div class="snake-hud-actions">
          <button type="button" id="snake-leave" class="snake-btn snake-btn-berry snake-btn-sm">LEAVE ARENA</button>
          <button type="button" id="snake-mute" class="snake-btn snake-btn-mint snake-btn-sm snake-mute-btn" aria-label="Mute sound" aria-pressed="false" title="Toggle sound">
            <svg class="icon-sound-on" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm11.5 3a3.5 3.5 0 0 0-2-3.16v6.32a3.5 3.5 0 0 0 2-3.16zm-2-7.5v2.06a6 6 0 0 1 0 10.88v2.06a8 8 0 0 0 0-15z" fill="currentColor"/></svg>
            <svg class="icon-sound-off" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm12.6 3 2.7 2.7-1.4 1.4-2.7-2.7-2.7 2.7-1.4-1.4 2.7-2.7-2.7-2.7 1.4-1.4 2.7 2.7 2.7-2.7 1.4 1.4-2.7 2.7z" fill="currentColor"/></svg>
          </button>
        </div>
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
  prev.onclick = () => { audio.click(); choose(-1); };
  next.onclick = () => { audio.click(); choose(1); };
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
  const status = controls.querySelector<HTMLElement>('#snake-status')!;
  const bgLabelName = controls.querySelector<HTMLElement>('.snake-bg-label b')!;
  const bgButtons = [...controls.querySelectorAll<HTMLButtonElement>('.snake-bg-swatch')];
  const leave = output.querySelector<HTMLButtonElement>('#snake-leave')!;
  const muteBtn = output.querySelector<HTMLButtonElement>('#snake-mute')!;
  const canvas = output.querySelector<HTMLCanvasElement>('#snake-canvas')!;
  const render = createRenderer(canvas);
  render.setBackground(selectedBg);
  const game = output.querySelector<HTMLDialogElement>('#snake-game')!;
  const viewport = game.querySelector<HTMLElement>('.snake-viewport')!;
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
  const lastRunEl = controls.querySelector<HTMLElement>('#snake-last-run')!;
  const lastRunTitle = controls.querySelector<HTMLElement>('#snake-last-run-title')!;
  const lastRunBadge = controls.querySelector<HTMLElement>('#snake-last-run-badge')!;
  const lastRunScoreEl = controls.querySelector<HTMLElement>('#snake-last-run-score')!;
  const lastRunBestEl = controls.querySelector<HTMLElement>('#snake-last-run-best')!;
  const lastRunRankEl = controls.querySelector<HTMLElement>('#snake-last-run-rank')!;
  const lastRunLengthEl = controls.querySelector<HTMLElement>('#snake-last-run-length')!;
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
  let timer = 0, offlineTimer = 0, connectTimeout = 0;
  let alive = false;
  let prevScore = 0;
  let prevPowers: Timers = { vision: 0, shield: 0, giant: 0, magnet: 0 };
  let bestScore = readBestScore();
  let runScore = 0, runRank = 0, runTotal = 0, runLength = 0, bestRankInRun = Infinity;
  let hadRun = false;
  let lastRunWasNewBest = false;
  let celebratedDeath = false;
  let playMode: 'idle' | 'connecting' | 'online' | 'offline' | 'disconnected' = 'idle';
  let hasJoinedOnline = false;
  let lastOnlinePlayer: Snake | null = null;
  let offlineGame: SnakeGame | null = null;

  const syncMuteUi = () => {
    const muted = audio.isMuted();
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
  };
  syncMuteUi();
  muteBtn.onclick = () => {
    audio.toggleMute();
    syncMuteUi();
    if (!audio.isMuted()) audio.click();
  };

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
    btn.onclick = () => { audio.click(); applyBackground(getBackground(btn.dataset.bg).id); };
  }

  const hooks: { onServerChange?: () => void } = {};
  const serverPicker = createServerPicker({
    serverBtn: controls.querySelector<HTMLButtonElement>('#snake-server-btn')!,
    serverDialog: controls.querySelector<HTMLDialogElement>('#snake-server-dialog')!,
    serverGrid: controls.querySelector<HTMLElement>('.snake-server-grid')!,
    serverRefresh: controls.querySelector<HTMLButtonElement>('#snake-server-refresh')!,
    serverClose: controls.querySelector<HTMLButtonElement>('#snake-server-close')!,
    onServerChange: () => { hooks.onServerChange?.(); },
  });

  const leaderboard = createLeaderboardController({
    lobbyList: controls.querySelector<HTMLOListElement>('#snake-lobby-ranking')!,
    lobbyNote: controls.querySelector<HTMLElement>('#snake-lobby-ranking-note')!,
    endList: output.querySelector<HTMLOListElement>('#snake-alltime-board')!,
    endStatus: output.querySelector<HTMLElement>('#snake-alltime-status')!,
    endNote: output.querySelector<HTMLElement>('#snake-alltime-note')!,
    getServer: () => serverPicker.activeServer(),
    getLobbyName: () => name.value,
    getActiveNickname: () => nickname,
    getPlayMode: () => playMode,
  });
  hooks.onServerChange = () => { void leaderboard.refresh(); };
  void leaderboard.refresh();

  const triggerRespawn = () => {
    audio.unlock();
    audio.click();
    if (playMode === 'offline' && offlineGame) {
      offlineGame.respawn(playerId);
      update(offlineGame.snapshot());
      return;
    }
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'respawn' }));
  };

  const input = createSnakeInput({
    game,
    canvas,
    stick,
    knob,
    leaveButton: leave,
    isAlive: () => alive,
    isGameOverVisible: () => !end.hidden,
    onExit: () => exit(true),
    onRespawn: triggerRespawn,
    onUserGesture: () => audio.unlock(),
  });

  // Pages embeds the entire document beneath a fixed 64px navigation bar.
  const observer = window.parent === window ? null : new IntersectionObserver(([entry]) => {
    const { top, height } = entry.intersectionRect;
    if (!height) return;
    const inset = top > 0 ? 64 : 0;
    viewport.style.top = top + inset + 'px';
    viewport.style.height = Math.max(1, height - inset) + 'px';
  }, { threshold: Array.from({ length: 101 }, (_, i) => i / 100) });
  const animation = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 :
    window.setInterval(() => { if (!game.open && !document.hidden) preview.preview(selected, performance.now()); }, 40);

  function renderLobbyBest() {
    if (bestScore > 0) {
      lobbyBest.textContent = `BEST · ${bestScore}`;
      lobbyBest.hidden = false;
    } else {
      lobbyBest.hidden = true;
    }
  }
  renderLobbyBest();

  function commitBestScore(score: number): { isNewBest: boolean; prevBest: number } {
    const prevBest = bestScore;
    const isNewBest = score > prevBest && score > 0;
    if (isNewBest) {
      bestScore = score;
      saveBestScore(bestScore);
      renderLobbyBest();
    }
    return { isNewBest, prevBest };
  }

  function renderLastRunSummary(summary: {
    score: number;
    rank: number;
    total: number;
    length: number;
    isNewBest: boolean;
    wasOnline: boolean;
  }) {
    lastRunEl.classList.toggle('is-record', summary.isNewBest);
    lastRunTitle.textContent = summary.isNewBest ? 'NEW HIGH SCORE!' : 'LAST RUN';
    lastRunScoreEl.textContent = String(summary.score);
    lastRunBestEl.textContent = `Best ${bestScore}`;
    lastRunRankEl.textContent = summary.rank > 0 ? `Rank #${summary.rank}/${summary.total}` : '';
    lastRunRankEl.hidden = summary.rank <= 0;
    lastRunLengthEl.textContent = summary.length > 0 ? `Length ${summary.length}` : '';
    lastRunLengthEl.hidden = summary.length <= 0;
    lastRunBadge.classList.remove('is-online', 'is-offline');
    if (summary.wasOnline && summary.score > 0) {
      lastRunBadge.textContent = `${serverPicker.activeServer().code} · Saved`;
      lastRunBadge.classList.add('is-online');
    } else if (summary.wasOnline) {
      lastRunBadge.textContent = 'Score 0 · Not saved';
    } else {
      lastRunBadge.textContent = 'Offline · Local best';
      lastRunBadge.classList.add('is-offline');
    }
    lastRunEl.hidden = false;
  }

  function renderGameOverCelebration(me: Snake) {
    const { isNewBest, prevBest } = commitBestScore(me.score);
    lastRunWasNewBest = isNewBest;
    if (isNewBest) {
      audio.record();
    } else {
      audio.death();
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
    leaderboard.schedulePostDeathRefresh(me.score);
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

  function update(state: GameState) {
    const me = state.players.find(p => p.id === playerId);
    if (!me) return;
    hadRun = true;
    runScore = me.score;
    if (playMode === 'online' && me.alive) {
      lastOnlinePlayer = {
        ...me,
        powers: { ...me.powers },
        body: me.body.map(([x, y]) => [x, y] as [number, number]),
      };
    }
    const ranked = state.players.filter(p => p.alive).sort((a, b) => b.score - a.score);
    const wasAlive = alive;
    if (alive !== me.alive) {
      input.reset();
      input.setAngle(me.angle);
      alive = me.alive;
      if (alive) {
        runScore = me.score;
        runRank = 0;
        runTotal = 0;
        runLength = me.length ?? me.body.length;
        bestRankInRun = Infinity;
        prevScore = me.score;
        prevPowers = { ...(me.powers ?? { vision: 0, shield: 0, giant: 0, magnet: 0 }) };
        lastRunWasNewBest = false;
        celebratedDeath = false;
        canvas.focus();
      }
    }
    if (me.alive && wasAlive) {
      if (me.score > prevScore) audio.eat();
      if (POWERS.some(kind => (me.powers?.[kind] ?? 0) > (prevPowers[kind] ?? 0))) audio.powerup();
      prevScore = me.score;
      prevPowers = { ...(me.powers ?? { vision: 0, shield: 0, giant: 0, magnet: 0 }) };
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
        end.hidden = false;
        respawn.focus();
      } else {
        end.hidden = false;
      }
    } else {
      end.hidden = true;
    }
    if (input.hasOrigin()) stick.classList.toggle('boosting', Boolean(me.boosting || input.isBoosting()));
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

  function showDisconnect(isRetry: boolean, closeReason = '') {
    playMode = 'disconnected';
    alive = false;
    input.reset();
    end.hidden = true;
    setConnectionBadge('disconnected');
    retryBtn.disabled = false;
    retryBtn.textContent = 'RETRY';
    const lowerReason = closeReason.toLowerCase();
    if (lowerReason.includes('inactivity') || lowerReason.includes('game over') || lowerReason.includes('timed out')) {
      disconnectTitle.textContent = 'Session Timed Out';
      disconnectMsg.textContent = lowerReason.includes('inactivity')
        ? 'Your session ended due to inactivity. Reconnect to jump back in, or play offline.'
        : 'Your session timed out on the game over screen. Reconnect to jump back in, or play offline.';
      offlineBtn.textContent = 'PLAY OFFLINE';
    } else if (isRetry) {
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
      offlineGame.turn(playerId, input.getAngle(), input.isBoosting());
      offlineGame.tick();
      update(offlineGame.snapshot());
    }, TICK_MS);
  }

  function exit(showSummary = true) {
    const shouldSummarize = showSummary && hadRun;
    const wasOnline = playMode === 'online' || (playMode === 'disconnected' && hasJoinedOnline);
    const finalScore = runScore;
    const finalRank = runRank;
    const finalTotal = runTotal;
    const finalLength = runLength;
    let isNewBest = lastRunWasNewBest;
    const alreadyCelebrated = celebratedDeath;

    clearTimeout(connectTimeout);
    connectTimeout = 0;
    clearInterval(timer);
    timer = 0;
    clearInterval(offlineTimer);
    offlineTimer = 0;
    const current = socket;
    socket = null;
    if (wasOnline && current?.readyState === WebSocket.OPEN && finalScore > 0) {
      try {
        current.send(JSON.stringify({ type: 'leave' }));
      } catch {
        // Ignore send failures on already-closing sockets; server close hook also persists.
      }
    }
    current?.close();
    if (shouldSummarize) {
      if (!alreadyCelebrated) {
        const { isNewBest: beatBest } = commitBestScore(finalScore);
        if (beatBest) {
          isNewBest = true;
          audio.record();
        }
      }
      renderLastRunSummary({
        score: finalScore,
        rank: finalRank,
        total: finalTotal,
        length: finalLength,
        isNewBest,
        wasOnline,
      });
    }
    offlineGame = null;
    lastOnlinePlayer = null;
    hasJoinedOnline = false;
    playMode = 'idle';
    nickname = playerId = lastRanking = '';
    alive = false;
    prevScore = 0;
    prevPowers = { vision: 0, shield: 0, giant: 0, magnet: 0 };
    runScore = runRank = runTotal = runLength = 0;
    hadRun = false;
    lastRunWasNewBest = false;
    bestRankInRun = Infinity;
    celebratedDeath = false;
    input.reset();
    trails.clear();
    render.stop();
    observer?.disconnect();
    serverPicker.close();
    game.close();
    name.disabled = form.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled = false;
    serverPicker.setDisabled(false);
    board.replaceChildren();
    for (const { badge } of badges) badge.textContent = '';
    spawnBadge.textContent = '';
    setConnectionBadge('idle');
    renderLobbyBest();
    if (shouldSummarize && wasOnline && finalScore > 0) {
      leaderboard.schedulePostLeaveRefresh(finalScore, true);
    } else {
      leaderboard.clearPendingRefresh();
      void leaderboard.refresh();
    }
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
    trails.clear();
    lastRanking = '';
    const previousSocket = socket;
    socket = null;
    previousSocket?.close();

    playMode = 'connecting';
    setConnectionBadge(isRetry ? 'retrying' : 'connecting');
    retryBtn.disabled = true;
    retryBtn.textContent = 'RETRYING…';

    const url = new URL('/ws/snake', serverPicker.activeServer().url);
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
        exit(false);
        status.textContent = data.message;
      }
    };
    current.onclose = event => {
      if (socket !== current || playMode === 'offline' || playMode === 'idle') return;
      clearTimeout(connectTimeout);
      connectTimeout = 0;
      socket = null;
      showDisconnect(isRetry, typeof event?.reason === 'string' ? event.reason : '');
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
    audio.unlock();
    audio.click();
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
    serverPicker.close();
    name.disabled = form.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled = true;
    serverPicker.setDisabled(true);
    game.showModal();
    observer?.observe(game);
    hasJoinedOnline = false;
    lastOnlinePlayer = null;
    runScore = 0;
    hadRun = false;
    lastRunWasNewBest = false;
    connect(false);
    // Repeat the latest intent so a rate-limited packet cannot leave boost latched.
    timer = window.setInterval(() => {
      if (playMode === 'online' && alive && socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'turn', angle: input.getAngle(), boost: input.isBoosting() }));
      }
    }, TICK_MS);
  });
  retryBtn.onclick = () => { audio.click(); connect(true); };
  offlineBtn.onclick = () => { audio.click(); startOffline(); };
  leave.onclick = () => { audio.click(); exit(true); };
  game.oncancel = () => exit(true);
  respawn.onclick = triggerRespawn;
  window.addEventListener('offline', handleBrowserOffline);

  return () => {
    clearInterval(animation);
    serverPicker.destroy();
    leaderboard.destroy();
    input.destroy();
    audio.destroy();
    exit(false);
    window.removeEventListener('offline', handleBrowserOffline);
  };
}
