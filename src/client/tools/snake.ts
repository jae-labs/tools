import { suits } from '../../shared/snake-styles.ts';
import { detectRegionFromHost, resolveRegionNodes } from '../../shared/regions.ts';

import { restoreTrail, type Snake, POWERS, TICK_MS, type GameState } from '../../shared/snake.ts';
import { effects, createRenderer } from './snake-render.ts';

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
      <fieldset class="snake-look sm:col-span-2">
        <legend class="sr-only">Snake style</legend>
        <button type="button" aria-label="Previous style">‹</button>
        <canvas id="snake-preview" width="720" height="240" aria-label="Style preview"></canvas>
        <button type="button" aria-label="Next style">›</button>
        <output aria-live="polite"><strong></strong><span></span></output>
      </fieldset>
      <div class="flex flex-wrap gap-3 sm:col-span-2">
        <button type="submit" class="group hero-cta-sm hero-cta-primary relative inline-flex h-11 items-center justify-center overflow-hidden px-6 text-xs font-black uppercase leading-none text-black transition-all duration-200 hover:scale-[1.03] disabled:pointer-events-none disabled:opacity-40 cursor-pointer">
          <span class="relative z-10 tracking-[0.16em]">JOIN ARENA</span>
          <span class="absolute inset-0 translate-y-full bg-white/20 transition-transform group-hover:translate-y-0"></span>
        </button>
      </div>
    </form>`;
  output.innerHTML = `
    <div id="snake-overlay" class="rounded-xl border border-cyan-400/30 bg-black/50 p-5 text-sm leading-relaxed text-gray-300">
      <strong class="font-fira text-cyan-300">HOW TO PLAY</strong>
      <p class="mt-2">Point, drag or use WASD / arrows to steer. Hold Boost, Space or the mouse button to trade length for speed.</p>
      <p>Eat glowing orbs. Dodge other players and computer-controlled snakes. Edges wrap around.</p>
      <p class="mt-2 text-cyan-200">Follow the cyan pointer on your head. Steer near a fallen snake’s glowing trail to pull in orbs worth 5× the points and growth.</p>
      <div class="mt-3 flex flex-wrap gap-3">${POWERS.map(kind => {
        const { name, icon, colour } = effects[kind];
        return `<span class="flex items-center gap-1" style="color:${colour}"><svg width="20" height="20" viewBox="-18 -18 36 36" aria-hidden="true"><path d="${icon}" fill="none" stroke="currentColor" stroke-width="3"/></svg>${name}</span>`;
      }).join('')}</div>
      <p class="mt-3 text-xs text-gray-400">Choose the same region as friends. Each server instance hosts its own arena.</p>
      <p id="snake-status" role="status" class="mt-2 text-yellow-300"></p>
    </div>
    <dialog id="snake-game" aria-label="Multiplayer Snake">
      <div class="snake-viewport">
      <canvas id="snake-canvas" tabindex="0" aria-label="Snake arena"></canvas>
      <div class="snake-hud">
        <button id="snake-leave" class="hero-cta-sm hero-cta-danger h-11 cursor-pointer px-4 font-bold text-white">LEAVE ARENA</button>
        <div id="snake-stats"></div>
        <div id="snake-effects"></div>
        <span id="snake-connection" role="status"></span>
      </div>
      <aside class="snake-ranking">
        <strong class="text-yellow-300">LEADERBOARD</strong>
        <span id="snake-count" class="block text-gray-400"></span>
        <ol id="snake-leaderboard" class="mt-1"></ol>
      </aside>
      <div id="snake-stick" hidden><span></span></div>
      <button id="snake-boost" aria-label="Hold to boost">BOOST</button>
      <div id="snake-end" hidden>
        <strong class="text-2xl uppercase tracking-widest">Game over</strong>
        <p id="snake-result"></p>
        <button id="snake-respawn" class="hero-cta-sm hero-cta-primary h-11 cursor-pointer px-6 font-black text-black">PLAY AGAIN</button>
      </div>
      </div>
    </dialog>`;
  const form = controls.querySelector<HTMLFormElement>('#snake-join')!;
  const picker = form.querySelector('fieldset')!;
  const sample = picker.querySelector('canvas')!;
  const preview = createRenderer(sample);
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
  const region = controls.querySelector<HTMLSelectElement>('#snake-region')!;
  const leave = output.querySelector<HTMLButtonElement>('#snake-leave')!;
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
  const render = createRenderer(canvas);
  const game = output.querySelector<HTMLDialogElement>('#snake-game')!;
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
  const stats = output.querySelector<HTMLElement>('#snake-stats')!;
  const connection = output.querySelector<HTMLElement>('#snake-connection')!;
  const end = output.querySelector<HTMLElement>('#snake-end')!;
  const result = output.querySelector<HTMLElement>('#snake-result')!;
  const respawn = output.querySelector<HTMLButtonElement>('#snake-respawn')!;
  const boost = output.querySelector<HTMLButtonElement>('#snake-boost')!;
  const stick = output.querySelector<HTMLElement>('#snake-stick')!;
  const knob = stick.querySelector('span')!;
  let trails = new Map<string, Snake>();
  let socket: WebSocket | null = null;
  let food: GameState['food'] = [];
  let playerId = '', nickname = '', lastRanking = '';
  let retry = 0, timer = 0, angle = 0;
  let alive = false, boosting = false;
  let origin: { x: number; y: number; id: number } | undefined;

  function resetInput() {
    boosting = false;
    origin = undefined;
    stick.hidden = true;
  }

  function update(state: GameState) {
    const me = state.players.find(p => p.id === playerId);
    if (!me) return;
    if (alive !== me.alive) {
      resetInput();
      angle = me.angle;
      alive = me.alive;
      if (alive) canvas.focus();
    }
    end.hidden = alive;
    if (!alive) result.textContent = `Score · ${me.score}`;
    boost.classList.toggle('active', me.boosting);
    const ranked = state.players.filter(p => p.alive).sort((a, b) => b.score - a.score);
    const humans = state.players.filter(p => !p.bot).length;
    const bots = state.players.length - humans;
    stats.textContent = alive ? `Score ${me.score} · Rank ${ranked.indexOf(me) + 1}/${ranked.length}\nLength ${me.length ?? me.body.length}` : `Score ${me.score}`;
    stats.style.color = me.colour;
    for (const { badge, kind } of badges) {
      const remaining = alive && me.powers?.[kind];
      const label = remaining ? `${effects[kind].name} ${Math.ceil(remaining * TICK_MS / 1000)}s` : '';
      if (badge.textContent !== label) badge.textContent = label;
    }
    render.update(state, playerId);
    const top = ranked.slice(0, 5);
    if (alive && !top.includes(me)) top.push(me);
    const ranking = JSON.stringify(top.map(p => [p.id, p.score, ranked.indexOf(p), p === me]));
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
      position.textContent = String(ranked.indexOf(p) + 1).padStart(2, '0');
      row.classList.toggle('self', p === me);
      row.append(position, label, String(p.score));
      board.append(row);
    }
  }

  function exit() {
    clearTimeout(retry);
    clearInterval(timer);
    const current = socket;
    socket = null;
    current?.close();
    nickname = playerId = lastRanking = '';
    alive = false;
    resetInput();
    trails.clear();
    render.stop();
    observer?.disconnect();
    game.close();
    name.disabled = region.disabled = form.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled = false;
    board.replaceChildren();
    for (const { badge } of badges) badge.textContent = '';
    connection.textContent = stats.textContent = count.textContent = '';
    end.hidden = true;
  }

  function connect() {
    const url = new URL('/ws/snake', region.value);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    const current = new WebSocket(url);
    socket = current;
    current.onopen = () => current.send(JSON.stringify({ type: 'join', name: nickname, look: selected }));
    current.onmessage = event => {
      if (socket !== current) return;
      let data;
      try { data = JSON.parse(String(event.data)); } catch { connection.textContent = 'Invalid server update'; return; }
      if (data.type === 'joined') {
        playerId = data.id;
        connection.textContent = 'Connected';
      } else if (data.type === 'state') {
        if (data.food) food = data.food;
        const players = data.players.map((p: Snake) => restoreTrail(p, trails.get(p.id)));
        trails = new Map(players.map((p: Snake) => [p.id, p]));
        update({ ...data, players, food });
      }
      else if (data.type === 'error') { exit(); status.textContent = data.message; }
    };
    current.onclose = () => {
      if (socket !== current) return;
      alive = false;
      resetInput();
      connection.textContent = 'Reconnecting…';
      retry = window.setTimeout(connect, 2000);
    };
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (socket) return;
    nickname = name.value.trim().replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 20);
    if (!nickname) { status.textContent = 'Enter a name using letters or numbers'; return; }
    status.textContent = '';
    name.disabled = region.disabled = form.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled = true;
    game.showModal();
    observer?.observe(game);
    connection.textContent = 'Connecting…';
    connect();
    // Repeat the latest intent so a rate-limited packet cannot leave boost latched.
    timer = window.setInterval(() => {
      if (alive && socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'turn', angle, boost: boosting }));
    }, TICK_MS);
  });
  leave.onclick = exit;
  game.oncancel = exit;
  respawn.onclick = () => {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'respawn' }));
  };
  game.onkeydown = event => {
    if (event.key === 'Escape') { event.preventDefault(); exit(); return; }
    if (!alive) return;
    const directions = new Map([['ArrowUp', -Math.PI / 2], ['w', -Math.PI / 2], ['ArrowDown', Math.PI / 2],
      ['s', Math.PI / 2], ['ArrowLeft', Math.PI], ['a', Math.PI], ['ArrowRight', 0], ['d', 0]]);
    const direction = directions.get(event.key);
    if (direction !== undefined) { event.preventDefault(); angle = direction; }
    if (event.code === 'Space' && event.target !== leave) { event.preventDefault(); boosting = true; }
  };
  game.onkeyup = event => { if (event.code === 'Space') boosting = false; };
  canvas.onpointerdown = event => {
    canvas.setPointerCapture(event.pointerId);
    if (event.pointerType === 'mouse') { boosting = true; return; }
    origin = { x: event.clientX, y: event.clientY, id: event.pointerId };
    stick.hidden = false;
    stick.style.left = origin.x + 'px';
    stick.style.top = origin.y - canvas.getBoundingClientRect().top + 'px';
    knob.style.transform = '';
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
  canvas.onlostpointercapture = event => {
    if (event.pointerType === 'mouse') boosting = false;
    if (origin?.id === event.pointerId) { origin = undefined; stick.hidden = true; }
  };
  boost.onpointerdown = event => { boost.setPointerCapture(event.pointerId); boosting = true; };
  boost.onlostpointercapture = () => { boosting = false; };
  window.addEventListener('blur', resetInput);
  return () => { clearInterval(animation); exit(); window.removeEventListener('blur', resetInput); };
}
