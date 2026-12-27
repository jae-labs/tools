import { detectRegionFromHost, resolveRegionNodes } from '../../shared/regions.ts';

type Point = { x: number; y: number };
type Player = { id: string; name: string; colour: string; body: Point[]; score: number; alive: boolean };
type GameState = { type: 'state'; size: number; food: Point[]; obstacles?: Point[]; players: Player[] };

const VIEW_CELLS = 24;

export function mountSnakeTool(controls: HTMLElement, output: HTMLElement): () => void {
  controls.innerHTML = `
    <form id="snake-join" class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-end">
      <div class="min-w-0">
        <label for="snake-name" class="mb-2 block font-fira text-[11px] font-bold uppercase tracking-[0.14em] text-[#aaa]">Player name</label>
        <input id="snake-name" maxlength="20" autocomplete="nickname" placeholder="Enter your nickname" class="cyber-input min-w-0 text-base sm:text-sm" required>
      </div>
      <div class="min-w-0">
        <label for="snake-region" class="mb-2 block font-fira text-[11px] font-bold uppercase tracking-[0.14em] text-[#aaa]">Arena region</label>
        <select id="snake-region" class="cyber-select w-full text-base sm:text-sm"></select>
      </div>
      <div class="flex flex-wrap gap-3 sm:col-span-2">
        <button type="submit" class="group hero-cta-sm hero-cta-primary relative inline-flex h-11 items-center justify-center overflow-hidden px-6 text-xs font-black uppercase leading-none text-black transition-all duration-200 hover:scale-[1.03] disabled:pointer-events-none disabled:opacity-40 cursor-pointer">
          <span class="relative z-10 tracking-[0.16em]">JOIN ARENA</span>
          <span class="absolute inset-0 translate-y-full bg-white/20 transition-transform group-hover:translate-y-0"></span>
        </button>
        <button id="snake-leave" type="button" class="hero-cta-sm hero-cta-danger relative hidden h-11 items-center justify-center px-6 text-xs font-black uppercase tracking-[0.16em] text-white cursor-pointer">LEAVE ARENA</button>
      </div>
    </form>`;
  output.innerHTML = `
    <section class="overflow-hidden rounded-xl border border-[#00ffff]/30 bg-[#030508]">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3 font-fira text-xs sm:px-5">
        <span class="font-bold uppercase tracking-[0.14em] text-[#00ffff]">● Live arena</span>
        <span id="snake-status" role="status" class="text-[#aaa]">Enter your name to play</span>
      </div>
      <div class="grid lg:grid-cols-[minmax(0,1fr)_230px]">
        <div class="min-w-0 p-3 sm:p-5 lg:border-r lg:border-white/10">
          <div class="relative overflow-hidden rounded-lg border border-[#00ffff]/25 bg-[#050b12]">
            <canvas id="snake-canvas" width="720" height="720" aria-label="Snake arena" class="block aspect-square w-full"></canvas>
            <div id="snake-overlay" class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#030508]/80 p-6 text-center">
              <span id="snake-overlay-title" class="font-fira text-lg font-bold uppercase tracking-[0.12em] text-white">Ready to play?</span>
              <span id="snake-overlay-hint" class="max-w-xs text-sm text-[#aaa]">Choose a name and a region, then join the arena.</span>
              <button id="snake-respawn" type="button" class="hero-cta-sm hero-cta-primary relative hidden h-11 items-center justify-center px-6 text-xs font-black uppercase tracking-[0.16em] text-black cursor-pointer">PLAY AGAIN</button>
            </div>
          </div>
          <div class="mt-4 flex flex-col items-center gap-2">
            <span class="font-fira text-[10px] uppercase tracking-[0.14em] text-[#858585]">Move · arrows / WASD / touch</span>
            <div class="grid grid-cols-3 gap-1.5" aria-label="Touch controls">
              <span></span><button type="button" data-direction="up" aria-label="Move up" class="snake-control">↑</button><span></span>
              <button type="button" data-direction="left" aria-label="Move left" class="snake-control">←</button><button type="button" data-direction="down" aria-label="Move down" class="snake-control">↓</button><button type="button" data-direction="right" aria-label="Move right" class="snake-control">→</button>
            </div>
          </div>
        </div>
        <aside class="border-t border-white/10 bg-black/40 p-4 sm:p-5 lg:border-t-0">
          <div class="flex items-center justify-between gap-3"><h3 class="font-fira text-xs font-bold uppercase tracking-[0.14em] text-[#f3eb2c]">Leaderboard</h3><span id="snake-count" class="font-fira text-[10px] text-[#858585]">0 players</span></div>
          <ol id="snake-leaderboard" class="mt-3 space-y-2 font-fira text-xs text-gray-300"></ol>
          <p class="mt-5 text-xs leading-relaxed text-[#aaa]">Collect food to grow. Edges wrap around; avoid obstacles and other snakes. Your colour is shown on the leaderboard.</p>
        </aside>
      </div>
      <p class="border-t border-white/10 px-4 py-3 text-xs leading-relaxed text-[#858585]">Choose the same region as your friends. Arenas are separate per server instance and reset on restart.</p>
    </section>`;
  const form = controls.querySelector<HTMLFormElement>('#snake-join')!;
  const name = controls.querySelector<HTMLInputElement>('#snake-name')!;
  const region = controls.querySelector<HTMLSelectElement>('#snake-region')!;
  const leave = controls.querySelector<HTMLButtonElement>('#snake-leave')!;
  const knownRegion = detectRegionFromHost(location.host);
  const productionHost = location.hostname === 'tools.justanother.engineer' || knownRegion !== 'local';
  if (productionHost) {
    for (const node of resolveRegionNodes({ currentOrigin: location.origin })) {
      if (!node.url) continue;
      const option = document.createElement('option'); option.value = node.url; option.textContent = node.label;
      option.selected = node.id === (knownRegion === 'local' ? 'eu-central-1' : knownRegion);
      region.append(option);
    }
  } else {
    const option = document.createElement('option'); option.value = location.origin; option.textContent = 'Local / preview'; region.append(option);
  }
  const status = output.querySelector<HTMLElement>('#snake-status')!;
  const canvas = output.querySelector<HTMLCanvasElement>('#snake-canvas')!;
  const ctx = canvas.getContext('2d');
  const board = output.querySelector<HTMLOListElement>('#snake-leaderboard')!;
  const count = output.querySelector<HTMLElement>('#snake-count')!;
  const overlay = output.querySelector<HTMLElement>('#snake-overlay')!;
  const overlayTitle = output.querySelector<HTMLElement>('#snake-overlay-title')!;
  const overlayHint = output.querySelector<HTMLElement>('#snake-overlay-hint')!;
  const respawn = output.querySelector<HTMLButtonElement>('#snake-respawn')!;
  let socket: WebSocket | null = null; let playerId = ''; let disposed = false; let retry: ReturnType<typeof setTimeout> | null = null; let nickname = '';

  function draw(state: GameState) {
    const me = state.players.find(player => player.id === playerId);
    board.replaceChildren();
    count.textContent = `${state.players.length} ${state.players.length === 1 ? 'player' : 'players'}`;
    for (const p of [...state.players].sort((a, b) => b.score - a.score).slice(0, 20)) {
      const li = document.createElement('li'); li.className = 'flex items-center justify-between gap-2 rounded border border-white/10 bg-black/60 px-3 py-2';
      const label = document.createElement('span'); label.className = 'min-w-0 truncate'; label.textContent = `${p.name}${p.id === playerId ? ' (you)' : ''}${p.alive ? '' : ' ✕'}`; label.style.color = p.colour;
      const score = document.createElement('span'); score.className = 'shrink-0 text-white'; score.textContent = String(p.score); li.append(label, score); board.append(li);
    }
    if (me) {
      overlay.classList.toggle('hidden', me.alive);
      overlay.classList.toggle('flex', !me.alive);
      respawn.classList.toggle('hidden', me.alive);
      respawn.classList.toggle('inline-flex', !me.alive);
      if (!me.alive) { overlayTitle.textContent = 'Game over'; overlayHint.textContent = `Score: ${me.score} · Ready for another round?`; }
    }
    if (!ctx) return;
    const view = Math.min(VIEW_CELLS, state.size);
    const cell = canvas.width / view;
    const head = me?.body[0] ?? { x: state.size / 2, y: state.size / 2 };
    const x0 = head.x - Math.floor(view / 2);
    const y0 = head.y - Math.floor(view / 2);
    const offset = (coordinate: number, origin: number) => ((coordinate - origin) % state.size + state.size) % state.size;
    const toX = (x: number) => offset(x, x0) * cell;
    const toY = (y: number) => offset(y, y0) * cell;
    ctx.fillStyle = '#050b12'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#10242c'; ctx.lineWidth = 1;
    for (let i = 0; i <= view; i++) { ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, canvas.height); ctx.moveTo(0, i * cell); ctx.lineTo(canvas.width, i * cell); ctx.stroke(); }
    for (const obstacle of state.obstacles ?? []) {
      const x = toX(obstacle.x), y = toY(obstacle.y);
      if (x >= canvas.width || y >= canvas.height) continue;
      ctx.fillStyle = '#354454'; ctx.strokeStyle = '#ff6675'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x + 2, y + 2, cell - 4, cell - 4, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff6675'; ctx.fillRect(x + cell * .25, y + cell * .44, cell * .5, cell * .12);
    }
    for (const f of state.food) {
      const x = toX(f.x) + cell / 2, y = toY(f.y) + cell / 2;
      if (x < 0 || y < 0 || x > canvas.width || y > canvas.height) continue;
      ctx.shadowColor = '#f3eb2c'; ctx.shadowBlur = 18; ctx.fillStyle = '#f3eb2c';
      ctx.beginPath(); ctx.arc(x, y, cell * .25, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = '#fff9b0'; ctx.beginPath(); ctx.arc(x - cell * .06, y - cell * .06, cell * .09, 0, Math.PI * 2); ctx.fill();
    }
    for (const p of state.players.filter(player => player.alive)) {
      ctx.shadowColor = p.colour; ctx.shadowBlur = 12;
      for (let i = p.body.length - 1; i >= 0; i--) {
        const part = p.body[i]; const x = toX(part.x), y = toY(part.y);
        if (x < -cell || y < -cell || x > canvas.width || y > canvas.height) continue;
        ctx.fillStyle = p.colour; ctx.globalAlpha = i === 0 ? 1 : .8;
        ctx.beginPath(); ctx.roundRect(x + 1, y + 1, cell - 2, cell - 2, cell * .32); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      const first = p.body[0]; const next = p.body[1]; const hx = toX(first.x), hy = toY(first.y);
      if (hx < -cell || hy < -cell || hx > canvas.width || hy > canvas.height) continue;
      const wrapDelta = (delta: number) => delta > 1 ? -1 : delta < -1 ? 1 : delta;
      const dx = next ? wrapDelta(first.x - next.x) : 1, dy = next ? wrapDelta(first.y - next.y) : 0;
      ctx.fillStyle = '#071118';
      for (const side of [-1, 1]) {
        const eyeX = hx + cell * (.5 + dx * .16 - dy * side * .19);
        const eyeY = hy + cell * (.5 + dy * .16 + dx * side * .19);
        ctx.beginPath(); ctx.arc(eyeX, eyeY, cell * .08, 0, Math.PI * 2); ctx.fill();
      }

    }
  }
  function connect() {
    if (disposed || !nickname) return;
    status.textContent = 'Connecting…';
    const url = new URL('/ws/snake', region.value); url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    const current = new WebSocket(url); socket = current;
    current.onopen = () => current.send(JSON.stringify({ type: 'join', name: nickname }));
    current.onmessage = event => { try { const data = JSON.parse(String(event.data)); if (data.type === 'joined') { playerId = data.id; status.textContent = 'Connected · good luck!'; } else if (data.type === 'state') draw(data as GameState); else if (data.type === 'error') { status.textContent = data.message; nickname = ''; socket = null; current.close(); name.disabled = false; region.disabled = false; form.querySelector('button')!.disabled = false; leave.classList.add('hidden'); leave.classList.remove('inline-flex'); } } catch { status.textContent = 'Invalid server update'; } };
    current.onclose = () => { if (!disposed && socket === current) { playerId = ''; status.textContent = 'Disconnected · reconnecting…'; retry = setTimeout(connect, 2000); } };
  }
  const send = (direction: string) => { if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'turn', direction })); };
  const onKey = (event: KeyboardEvent) => { if (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLSelectElement || document.activeElement instanceof HTMLTextAreaElement) return; if (socket?.readyState !== WebSocket.OPEN) return; const dirs: Record<string, string> = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' }; const direction = dirs[event.key]; if (direction) { event.preventDefault(); send(direction); } };
  document.addEventListener('keydown', onKey);
  form.addEventListener('submit', event => { event.preventDefault(); if (socket) return; nickname = name.value.trim().replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 20); if (!nickname) status.textContent = 'Enter a name using letters or numbers'; if (nickname) { name.disabled = true; region.disabled = true; form.querySelector('button')!.disabled = true; leave.classList.remove('hidden'); leave.classList.add('inline-flex'); connect(); } });
  leave.addEventListener('click', () => {
    if (retry) clearTimeout(retry);
    const current = socket; socket = null; current?.close();
    nickname = ''; playerId = ''; name.disabled = false; region.disabled = false;
    form.querySelector('button')!.disabled = false; leave.classList.add('hidden'); leave.classList.remove('inline-flex');
    status.textContent = 'Enter your name to play'; board.replaceChildren(); count.textContent = '0 players';
    overlayTitle.textContent = 'Ready to play?'; overlayHint.textContent = 'Choose a name and a region, then join the arena.';
    overlay.classList.remove('hidden'); overlay.classList.add('flex'); respawn.classList.add('hidden'); respawn.classList.remove('inline-flex');
  });
  output.querySelectorAll<HTMLButtonElement>('[data-direction]').forEach(button => button.addEventListener('click', () => send(button.dataset.direction!)));
  respawn.addEventListener('click', () => { if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'respawn' })); });
  return () => { disposed = true; if (retry) clearTimeout(retry); socket?.close(); document.removeEventListener('keydown', onKey); };
}
