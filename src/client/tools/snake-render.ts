import { SIZE, RADIUS, ROCK, TICK_MS, delta, type GameState, type Position } from '../../shared/snake.ts';

const sparks = ['#ffda48', '#25efff', '#ff56ac', '#8effac', '#b08cff', '#ff9858'];
const tau = Math.PI * 2;

export function createRenderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  let previous: GameState | undefined;
  let state: GameState | undefined;
  let received = 0;
  let frame = 0;
  let playerId = '';

  function dot(x: number, y: number, r: number, colour: string | CanvasGradient) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fill();
  }

  function paint(now: number) {
    if (!state) return;
    frame = requestAnimationFrame(paint);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const t = Math.min(1, Math.max(0, (now - received) / TICK_MS));
    const old = new Map(previous?.players.map(p => [p.id, p]));
    const players = state.players.map(p => {
      const before = old.get(p.id);
      if (!before?.alive || !p.alive) return p;
      return { ...p, body: p.body.map(([x, y], i): Position => {
        const [a, b] = before.body[Math.min(i, before.body.length - 1)];
        return [a + delta(x - a) * t, b + delta(y - b) * t];
      }) };
    });
    const me = players.find(p => p.id === playerId);
    if (!me) return;
    const [cx, cy] = me.body[0];
    const scale = Math.min(1.35, Math.max(.83, Math.min(w, h) / 720), 2600 / Math.max(w, h));
    const halfW = w / scale / 2, halfH = h / scale / 2;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, w * dpr / 2, h * dpr / 2);
    const fog = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.hypot(halfW, halfH));
    fog.addColorStop(0, '#0b2031');
    fog.addColorStop(1, '#030512');
    ctx.fillStyle = fog;
    ctx.fillRect(-halfW, -halfH, halfW * 2, halfH * 2);
    ctx.strokeStyle = '#51cfff12';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -cx % 60 - Math.ceil(halfW / 60) * 60; x < halfW; x += 60) {
      ctx.moveTo(x, -halfH); ctx.lineTo(x, halfH);
    }
    for (let y = -cy % 60 - Math.ceil(halfH / 60) * 60; y < halfH; y += 60) {
      ctx.moveTo(-halfW, y); ctx.lineTo(halfW, y);
    }
    ctx.stroke();
    for (const [a, b] of state.food) {
      const x = delta(a - cx), y = delta(b - cy);
      if (Math.abs(x) > halfW + 20 || Math.abs(y) > halfH + 20) continue;
      const colour = sparks[(a + b) % sparks.length];
      const r = 4.5 + Math.sin(now / 310 + a) * .8;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
      glow.addColorStop(0, colour + 'aa'); glow.addColorStop(1, colour + '00');
      dot(x, y, r * 4, glow); dot(x, y, r, colour); dot(x - 1, y - 1, r * .42, '#ffffffcc');
    }
    for (const [a, b] of state.obstacles) {
      const x = delta(a - cx), y = delta(b - cy);
      dot(x, y, ROCK + 6, '#ff446622'); dot(x, y, ROCK, '#ff526e'); dot(x, y, ROCK - 3, '#301327');
      ctx.strokeStyle = '#ff8498'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - 9, y - 9); ctx.lineTo(x + 9, y + 9);
      ctx.moveTo(x - 9, y + 9); ctx.lineTo(x + 9, y - 9); ctx.stroke();
    }
    for (const p of players) {
      if (!p.alive) continue;
      const { colour, body } = p;
      for (let i = body.length - 1; i >= 0; i--) {
        const x = delta(body[i][0] - cx), y = delta(body[i][1] - cy);
        if (Math.abs(x) > halfW + 32 || Math.abs(y) > halfH + 32) continue;
        const r = RADIUS * Math.min(1, .4 + (body.length - i) / 7);
        dot(x, y, r * (p.boosting ? 2 : 1.45), colour + (p.boosting ? '33' : '12'));
        const skin = ctx.createRadialGradient(x - r * .28, y - r * .4, 0, x, y, r);
        skin.addColorStop(0, '#eaffff'); skin.addColorStop(.35, colour);
        skin.addColorStop(1, '#071132');
        dot(x, y, r, skin);
        if (i % 4 === 2) dot(x, y, r * .95, '#03072733');
      }
      ctx.save();
      ctx.translate(delta(body[0][0] - cx), delta(body[0][1] - cy));
      ctx.rotate(p.angle);
      dot(0, 0, RADIUS + 1, colour);
      for (const side of [-1, 1]) {
        dot(4, side * 6, 5, '#fff'); dot(6, side * 6, 3.2, '#061025'); dot(7, side * 6 - 1, 1, '#fff');
      }
      ctx.restore();
    }

    const size = Math.min(138, w * .23, h * .22);
    ctx.setTransform(dpr, 0, 0, dpr, 16 * dpr, (h - size - 24) * dpr);
    ctx.fillStyle = '#020614cc'; ctx.fillRect(0, 0, size, size);
    ctx.lineWidth = 1; ctx.strokeStyle = '#41f9ff66'; ctx.strokeRect(0, 0, size, size);
    const ratio = size / SIZE;
    for (const [x, y] of state.obstacles) dot(x * ratio, y * ratio, 1.8, '#ff526e');
    for (const p of players) {
      if (!p.alive) continue;
      const [x, y] = p.body[0];
      if (p === me) dot(x * ratio, y * ratio, 5, '#fff');
      dot(x * ratio, y * ratio, p === me ? 3.5 : 2.5, p.colour);
    }
  }

  return {
    update(next: GameState, id: string) {
      playerId = id;
      previous = state;
      state = next;
      received = performance.now();
      if (!frame) frame = requestAnimationFrame(paint);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = state = undefined;
    },
  };
}
