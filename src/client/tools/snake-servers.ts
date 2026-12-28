import { detectRegionFromHost, resolveRegionNodes } from '../../shared/regions.ts';

const PROBE_TIMEOUT_MS = 3500;

export interface ServerEntry {
  id: string;
  code: string;
  label: string;
  city: string;
  url: string;
  latency: number | null;
  players: number | null;
  online: boolean | null; // null while probing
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

export interface ServerPickerOptions {
  serverBtn: HTMLButtonElement;
  serverDialog: HTMLDialogElement;
  serverGrid: HTMLElement;
  serverRefresh: HTMLButtonElement;
  serverClose: HTMLButtonElement;
  onServerChange: (server: ServerEntry) => void;
}

export interface ServerPicker {
  activeServer(): ServerEntry;
  render(): void;
  probe(): void;
  setDisabled(disabled: boolean): void;
  close(): void;
  destroy(): void;
}

export function createServerPicker(opts: ServerPickerOptions): ServerPicker {
  const { serverBtn, serverDialog, serverGrid, serverRefresh, serverClose, onServerChange } = opts;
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

  const activeServer = (): ServerEntry => servers.find(s => s.id === selectedServerId) ?? servers[0];

  const render = () => {
    const current = activeServer();
    const currentTier = signalTier(current);
    serverBtn.querySelector('.snake-server-btn-code')!.textContent = current.code;
    serverBtn.querySelector('.snake-server-btn-name')!.textContent = current.label;
    serverBtn.querySelector('.snake-server-btn-players')!.textContent = playerLabel(current);
    const pingSlot = serverBtn.querySelector('.snake-server-btn-ping')!;
    pingSlot.replaceChildren(
      createSignalBars(currentTier.bars, currentTier.cls),
      Object.assign(document.createElement('span'), { textContent: currentTier.text }),
    );
    serverBtn.classList.toggle('is-offline', current.online === false);

    const sorted = [...servers].sort((a, b) => {
      const rank = (s: ServerEntry) => (s.online === true ? 0 : s.online === null ? 1 : 2);
      const diff = rank(a) - rank(b);
      if (diff !== 0) return diff;
      return (a.latency ?? Number.POSITIVE_INFINITY) - (b.latency ?? Number.POSITIVE_INFINITY);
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
        render();
        onServerChange(activeServer());
        serverDialog.close();
      };
      serverGrid.append(tile);
    }
  };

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
      const players = typeof body.players === 'number' && Number.isFinite(body.players) && body.players >= 0
        ? Math.floor(body.players)
        : null;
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

  const probe = () => {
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
            server.latency = keepBestRtt && server.latency !== null
              ? Math.min(server.latency, result.latency)
              : result.latency;
          } else if (!keepBestRtt || server.latency === null) {
            server.latency = null;
          }
          if (result.players !== null || !keepBestRtt) server.players = result.players;
          autoPickBestServer();
          render();
        }),
      );
    };

    void runPass(false).then(() => {
      if (controller.signal.aborted) return;
      onServerChange(activeServer());
      secondProbeTimer = window.setTimeout(() => {
        if (controller.signal.aborted) return;
        void runPass(true).finally(() => {
          if (!controller.signal.aborted) serverRefresh.disabled = false;
        });
      }, 120);
    });
  };

  serverBtn.onclick = () => {
    if (serverBtn.disabled) return;
    render();
    serverDialog.showModal();
  };
  serverClose.onclick = () => serverDialog.close();
  serverRefresh.onclick = () => probe();
  serverDialog.onclick = event => {
    if (event.target === serverDialog) serverDialog.close();
  };

  render();
  probe();

  return {
    activeServer,
    render,
    probe,
    setDisabled(disabled: boolean) {
      serverBtn.disabled = disabled;
    },
    close() {
      if (serverDialog.open) serverDialog.close();
    },
    destroy() {
      probeController?.abort();
      clearTimeout(secondProbeTimer);
      if (serverDialog.open) serverDialog.close();
    },
  };
}
