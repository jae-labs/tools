import type { ServerEntry } from './snake-servers.ts';

const FETCH_TIMEOUT_MS = 3500;

export interface LeaderboardEntry {
  name: string;
  score: number;
  length: number;
  gamesPlayed: number;
  updatedAt: string;
}

export interface LeaderboardControllerOptions {
  lobbyList: HTMLOListElement;
  lobbyNote: HTMLElement;
  endList: HTMLOListElement;
  endStatus: HTMLElement;
  endNote: HTMLElement;
  getServer: () => ServerEntry;
  getLobbyName: () => string;
  getActiveNickname: () => string;
  getPlayMode: () => 'idle' | 'connecting' | 'online' | 'offline' | 'disconnected';
}

export interface LeaderboardController {
  refresh(): Promise<void>;
  render(): void;
  schedulePostDeathRefresh(score: number): void;
  schedulePostLeaveRefresh(score: number, wasOnline: boolean): void;
  clearPendingRefresh(): void;
  destroy(): void;
}

function renderList(
  listEl: HTMLOListElement,
  entries: LeaderboardEntry[],
  maxRows: number,
  highlightName: string,
) {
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

export function createLeaderboardController(opts: LeaderboardControllerOptions): LeaderboardController {
  let entries: LeaderboardEntry[] = [];
  let unavailable = false;
  let controller: AbortController | null = null;
  const retryTimers: number[] = [];

  const render = () => {
    const server = opts.getServer();
    renderList(opts.lobbyList, entries, 10, opts.getLobbyName());
    if (unavailable) {
      opts.lobbyNote.textContent = `All-time ranking for ${server.label} is unavailable right now.`;
    } else if (entries.length === 0) {
      opts.lobbyNote.textContent = `No online scores saved for ${server.label} yet — be the first!`;
    } else {
      opts.lobbyNote.textContent = `Top online scores for ${server.label}. Only online matches are saved.`;
    }

    renderList(opts.endList, entries, 5, opts.getActiveNickname());
    opts.endStatus.classList.remove('is-online', 'is-offline');
    if (opts.getPlayMode() === 'offline') {
      opts.endStatus.textContent = 'Offline · Not saved';
      opts.endStatus.classList.add('is-offline');
      opts.endNote.textContent = 'Offline run — play online to save scores to the ranking.';
      opts.endNote.hidden = false;
    } else if (unavailable) {
      opts.endStatus.textContent = 'Unavailable';
      opts.endNote.textContent = 'Ranking could not be loaded right now.';
      opts.endNote.hidden = false;
    } else {
      opts.endStatus.textContent = `${server.code} · Online · Saved`;
      opts.endStatus.classList.add('is-online');
      opts.endNote.textContent = entries.length === 0 ? `No online scores saved for ${server.label} yet — be the first!` : '';
      opts.endNote.hidden = entries.length > 0;
    }
  };

  const refresh = async () => {
    controller?.abort();
    const nextController = new AbortController();
    controller = nextController;
    try {
      const target = new URL('/api/snake/leaderboard?limit=10', opts.getServer().url).toString();
      const timeout = AbortSignal.timeout(FETCH_TIMEOUT_MS);
      const combined = typeof AbortSignal.any === 'function'
        ? AbortSignal.any([nextController.signal, timeout])
        : nextController.signal;
      const res = await fetch(target, { signal: combined, cache: 'no-store' });
      if (nextController.signal.aborted) return;
      if (!res.ok) {
        unavailable = true;
        render();
        return;
      }
      const data = (await res.json()) as { entries?: unknown };
      if (nextController.signal.aborted) return;
      const list = Array.isArray(data.entries) ? data.entries : [];
      entries = list.filter((item): item is LeaderboardEntry => (
        Boolean(item) && typeof item === 'object'
        && typeof (item as LeaderboardEntry).name === 'string'
        && typeof (item as LeaderboardEntry).score === 'number'
      ));
      unavailable = false;
      render();
    } catch {
      if (nextController.signal.aborted) return;
      unavailable = true;
      render();
    }
  };

  const clearPendingRefresh = () => {
    while (retryTimers.length > 0) {
      clearTimeout(retryTimers.pop());
    }
  };

  return {
    refresh,
    render,
    clearPendingRefresh,
    schedulePostDeathRefresh(score: number) {
      render();
      clearPendingRefresh();
      if (opts.getPlayMode() === 'online') {
        void refresh();
        if (score > 0) {
          retryTimers.push(window.setTimeout(() => {
            void refresh();
          }, 350));
        }
      }
    },
    schedulePostLeaveRefresh(score: number, wasOnline: boolean) {
      clearPendingRefresh();
      void refresh();
      if (wasOnline && score > 0) {
        retryTimers.push(
          window.setTimeout(() => { void refresh(); }, 350),
          window.setTimeout(() => { void refresh(); }, 1100),
        );
      }
    },
    destroy() {
      controller?.abort();
      clearPendingRefresh();
    },
  };
}
