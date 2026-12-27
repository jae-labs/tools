import { detectRegionFromHost, resolveRegionNodes } from '../../shared/regions.ts';

type Point = { x: number; y: number };
type Player = { id: string; name: string; colour: string; body: Point[]; score: number; alive: boolean };
type GameState = { type: 'state'; size: number; food: Point[]; players: Player[] };

export function mountSnakeTool(controls: HTMLElement, output: HTMLElement): () => void {
  controls.innerHTML = `<form id="snake-join" class="flex flex-wrap gap-3 p-4 border-b border-white/10"><label class="sr-only" for="snake-name">Nickname</label><input id="snake-name" maxlength="20" autocomplete="nickname" placeholder="Choose your nickname" class="min-w-0 flex-1 rounded border border-cyan-400/30 bg-black px-3 py-2 font-fira text-sm text-white" required><label class="sr-only" for="snake-region">Arena region</label><select id="snake-region" aria-label="Arena region" class="rounded border border-cyan-400/30 bg-black px-3 py-2 font-fira text-sm text-white"></select><button class="rounded bg-[#f3eb2c] px-5 py-2 font-fira text-sm font-bold text-black hover:bg-white">JOIN ARENA</button></form>`;
  output.innerHTML = `<div class="p-4 sm:p-6"><div class="mb-4 flex flex-wrap items-center justify-between gap-2 font-fira text-xs"><span class="text-[#00ffff]">● MULTIPLAYER SNAKE</span><span id="snake-status" role="status" class="text-gray-400">Choose a nickname to join</span></div><div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_200px]"><div><canvas id="snake-canvas" width="720" height="720" aria-label="Snake arena" class="w-full rounded-lg border border-cyan-400/30 bg-[#050b12]"></canvas><div class="mt-3 flex justify-center gap-2" aria-label="Touch controls"><button type="button" data-direction="left" aria-label="Move left" class="snake-control">←</button><button type="button" data-direction="up" aria-label="Move up" class="snake-control">↑</button><button type="button" data-direction="down" aria-label="Move down" class="snake-control">↓</button><button type="button" data-direction="right" aria-label="Move right" class="snake-control">→</button></div></div><aside class="rounded-lg border border-white/10 bg-black/50 p-4"><h3 class="font-fira text-sm text-[#f3eb2c]">LEADERBOARD</h3><ol id="snake-leaderboard" class="mt-3 space-y-2 font-fira text-xs text-gray-300"></ol><p class="mt-6 text-xs leading-relaxed text-gray-400">Eat the glowing dots to grow. Avoid walls and snakes. Use arrow keys, WASD, or the controls below the arena.</p><button id="snake-respawn" type="button" class="mt-4 hidden rounded border border-cyan-400 px-3 py-2 font-fira text-xs text-cyan-300">PLAY AGAIN</button></aside></div><p class="mt-4 text-xs text-gray-500">Choose the same region as your friends. Arenas are separate per server instance and reset on restart.</p></div>`;
  const form = controls.querySelector<HTMLFormElement>('#snake-join')!;
  const name = controls.querySelector<HTMLInputElement>('#snake-name')!;
  const region = controls.querySelector<HTMLSelectElement>('#snake-region')!;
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
  const respawn = output.querySelector<HTMLButtonElement>('#snake-respawn')!;
  let socket: WebSocket | null = null; let playerId = ''; let disposed = false; let retry: ReturnType<typeof setTimeout> | null = null; let nickname = '';
  function draw(state: GameState) {
    if (!ctx) return;
    const cell = canvas.width / state.size;
    ctx.fillStyle = '#050b12'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#10212b'; ctx.lineWidth = 0.5;
    for (let i = 0; i <= state.size; i++) { ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, canvas.height); ctx.moveTo(0, i * cell); ctx.lineTo(canvas.width, i * cell); ctx.stroke(); }
    ctx.fillStyle = '#f3eb2c'; for (const f of state.food) { ctx.beginPath(); ctx.arc((f.x + .5) * cell, (f.y + .5) * cell, cell * .25, 0, Math.PI * 2); ctx.fill(); }
    for (const p of state.players.filter(p => p.alive)) {
      ctx.fillStyle = p.colour;
      p.body.forEach((part, i) => { ctx.globalAlpha = i === 0 ? 1 : .72; ctx.fillRect(part.x * cell + 1, part.y * cell + 1, cell - 2, cell - 2); });
      ctx.globalAlpha = 1; const head = p.body[0]; ctx.font = '12px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(p.name, (head.x + .5) * cell, Math.max(12, head.y * cell - 4));
    }
    board.replaceChildren();
    for (const p of [...state.players].sort((a, b) => b.score - a.score).slice(0, 20)) { const li = document.createElement('li'); li.className = 'flex justify-between gap-2'; const label = document.createElement('span'); label.textContent = `${p.name}${p.id === playerId ? ' (you)' : ''}${p.alive ? '' : ' ✕'}`; label.style.color = p.colour; const score = document.createElement('span'); score.textContent = String(p.score); li.append(label, score); board.append(li); }
    const me = state.players.find(p => p.id === playerId); respawn.classList.toggle('hidden', !me || me.alive);
  }
  function connect() {
    if (disposed || !nickname) return;
    status.textContent = 'Connecting…';
    const url = new URL('/ws/snake', region.value); url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    const current = new WebSocket(url); socket = current;
    current.onopen = () => current.send(JSON.stringify({ type: 'join', name: nickname }));
    current.onmessage = event => { try { const data = JSON.parse(String(event.data)); if (data.type === 'joined') { playerId = data.id; status.textContent = 'Connected · use arrows or WASD'; } else if (data.type === 'state') draw(data as GameState); else if (data.type === 'error') { status.textContent = data.message; nickname = ''; socket = null; current.close(); name.disabled = false; region.disabled = false; form.querySelector('button')!.disabled = false; } } catch { status.textContent = 'Invalid server update'; } };
    current.onclose = () => { if (!disposed && socket === current) { playerId = ''; status.textContent = 'Disconnected · reconnecting…'; retry = setTimeout(connect, 2000); } };
  }
  const send = (direction: string) => { if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'turn', direction })); };
  const onKey = (event: KeyboardEvent) => { if (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLSelectElement || document.activeElement instanceof HTMLTextAreaElement) return; if (socket?.readyState !== WebSocket.OPEN) return; const dirs: Record<string, string> = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' }; const direction = dirs[event.key]; if (direction) { event.preventDefault(); send(direction); } };
  document.addEventListener('keydown', onKey);
  form.addEventListener('submit', event => { event.preventDefault(); if (socket) return; nickname = name.value.trim().replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 20); if (!nickname) status.textContent = 'Enter a name using letters or numbers'; if (nickname) { name.disabled = true; region.disabled = true; form.querySelector('button')!.disabled = true; connect(); } });
  output.querySelectorAll<HTMLButtonElement>('[data-direction]').forEach(button => button.addEventListener('click', () => send(button.dataset.direction!)));
  respawn.addEventListener('click', () => { if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'respawn' })); });
  return () => { disposed = true; if (retry) clearTimeout(retry); socket?.close(); document.removeEventListener('keydown', onKey); };
}
