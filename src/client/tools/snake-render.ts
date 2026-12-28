import { SIZE, RADIUS, TICK_MS, delta, type GameState, type Position } from '../../shared/snake.ts';

const sparks = ['#ffed37', '#00f6ff', '#ff249c', '#47ffbc', '#b469ff', '#ff784c'];
const tau = Math.PI * 2;

// A seamless tile in world coordinates keeps the mesh aligned at both wrap seams.
function arenaTile(ctx: CanvasRenderingContext2D) {
  const tile = document.createElement('canvas');
  tile.width = 480;
  tile.height = 288;
  const g = tile.getContext('2d')!;
  g.scale(2, 2);
  g.fillStyle = '#07071a';
  g.fillRect(0, 0, 240, 144);
  for (let y = 0; y < 144; y += 4) {
    for (let x = 0; x < 240; x += 4) {
      g.fillStyle = (x + y) % 12 ? '#ab79ff16' : '#65faff29';
      g.beginPath();
      g.arc(x + 1 + y % 8 / 2, y + 2, .95, 0, tau);
      g.fill();
    }
  }
  g.lineCap = 'round';
  g.lineWidth = 1.4;
  g.setLineDash([22, 3, 5, 3, 2, 6]);
  g.strokeStyle = '#9252ff59';
  for (let col = -1; col <= 2; col++) {
    for (let row = -1; row <= 1; row++) {
      const x = col * 120, y = row * 144 + Math.abs(col % 2) * 72;
      g.beginPath();
      g.moveTo(x - 80, y); g.lineTo(x - 40, y - 72);
      g.lineTo(x + 40, y - 72); g.lineTo(x + 80, y);
      g.stroke();
    }
  }
  // Etched traces and isolated lit contacts on the hex panels.
  g.setLineDash([]);
  for (const [x, y, colour] of [[120, 72, '#00eaff'], [0, 0, '#ff38c8'], [240, 144, '#ff38c8']] as const) {
    g.save();
    g.translate(x, y);
    g.strokeStyle = colour + '42';
    g.lineWidth = 1;
    for (const side of [-1, 1]) {
      g.rotate(Math.PI);
      g.beginPath();
      g.moveTo(-65, 0); g.lineTo(-34, -56); g.lineTo(-4, -56);
      g.lineTo(4, -48); g.lineTo(22, -48); g.stroke();
      g.fillStyle = colour + '88';
      g.fillRect(20, -50, 4, 4);
      if (side > 0) {
        g.fillStyle = colour + '55';
        for (let i = 0; i < 3; i++) g.fillRect(15 + i * 6, 60, 3, 5);
      }
    }
    g.restore();
  }
  const pattern = ctx.createPattern(tile, 'repeat')!;
  pattern.setTransform(new DOMMatrix().scale(.5));
  return pattern;
}

export function createRenderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const mesh = arenaTile(ctx);
  const bursts: { point: Position; colour: string; start: number; death: boolean }[] = [];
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

  function helmet(colour: string, boosting: boolean) {
    ctx.save();
    ctx.lineJoin = 'round';
    const plate = (points: number[], fill: string, edge: string) => {
      ctx.beginPath();
      ctx.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
      ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
      ctx.strokeStyle = edge; ctx.lineWidth = 1.6; ctx.stroke();
    };
    dot(0, 0, 23, colour + '24');
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(1, side);
      plate([-4, 8, -23, 19, -9, 17, 5, 11], '#321348', colour);
      ctx.restore();
    }
    plate([-13,-9, -6,-15, 7,-14, 16,-7, 16,7, 7,14, -6,15, -13,9], '#151331', colour);
    plate([-11,-6, -6,-11, 0,-11, -4,0, 0,11, -6,11, -11,6], colour, '#fff');
    plate([2,-12, 12,-7, 14,0, 12,7, 2,12, 6,0], '#050514', '#998bfa');
    ctx.shadowColor = '#00ffff';
    ctx.shadowBlur = boosting ? 14 : 7;
    plate([5,-9, 11,-5, 12,0, 11,5, 5,9, 8,0], '#fff', '#00ffff');
    ctx.restore();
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
    const scale = Math.min(1.35, Math.max(.68, Math.min(w, h) / 840), 2600 / Math.max(w, h));
    const halfW = w / scale / 2, halfH = h / scale / 2;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, w * dpr / 2, h * dpr / 2);
    ctx.save();
    ctx.translate(-cx, -cy);
    ctx.fillStyle = mesh;
    ctx.fillRect(cx - halfW, cy - halfH, halfW * 2, halfH * 2);
    ctx.restore();
    const fog = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.hypot(halfW, halfH));
    fog.addColorStop(0, '#00dfff0c');
    fog.addColorStop(.72, '#6211a329');
    fog.addColorStop(1, '#010414ba');
    ctx.fillStyle = fog;
    ctx.fillRect(-halfW, -halfH, halfW * 2, halfH * 2);
    for (const [a, b] of state.food) {
      const x = delta(a - cx), y = delta(b - cy);
      if (Math.abs(x) > halfW + 20 || Math.abs(y) > halfH + 20) continue;
      const colour = sparks[(a + b) % sparks.length];
      const r = 4.4 + (a % 4) + Math.sin(now / 310 + a) * .65;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
      glow.addColorStop(0, colour + '99'); glow.addColorStop(1, colour + '00');
      dot(x, y, r * 2.6, glow); dot(x, y, r, colour); dot(x - .6, y - .8, r * .69, '#ffffff99');
    }
    const oldDrops = new Map(previous?.drops?.map(d => [d[0], d]));
    for (const [id, a, b, colour] of state.drops ?? []) {
      const prior = oldDrops.get(id);
      const x = delta(a - cx - (prior ? delta(a - prior[1]) * (1 - t) : 0));
      const y = delta(b - cy - (prior ? delta(b - prior[2]) * (1 - t) : 0));
      if (Math.abs(x) > halfW + 46 || Math.abs(y) > halfH + 46) continue;
      const r = 10 + Math.sin(now / 125 + id) * 1.5;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
      halo.addColorStop(0, '#fff');
      halo.addColorStop(.26, colour + 'ee');
      halo.addColorStop(.55, colour + '55');
      halo.addColorStop(1, colour + '00');
      dot(x, y, r * 4, halo);
      dot(x, y, r, colour);
      dot(x, y, r * .68, '#fff');
      for (const side of [-1, 1]) {
        const angle = now / 260 + id;
        dot(x + side * Math.cos(angle) * 15, y + side * Math.sin(angle) * 15, 1.9, '#fff');
      }
    }
    for (const p of players) {
      if (!p.alive) continue;
      const { colour, body } = p;
      const trail = new Path2D();
      let lastX = Infinity, lastY = Infinity;
      for (const [a, b] of body) {
        const x = delta(a - cx), y = delta(b - cy);
        // Never join the two distant sides of the camera across a seam.
        if (Math.abs(x - lastX) > SIZE / 2 || Math.abs(y - lastY) > SIZE / 2) trail.moveTo(x, y);
        else trail.lineTo(x, y);
        lastX = x; lastY = y;
      }
      ctx.lineCap = ctx.lineJoin = 'round';
      const stroke = (width: number, ink: string) => {
        ctx.lineWidth = width; ctx.strokeStyle = ink; ctx.stroke(trail);
      };
      stroke(RADIUS * (p.boosting ? 3.2 : 2.5), colour + (p.boosting ? '44' : '18'));
      stroke(RADIUS * 2, colour);
      stroke(RADIUS * 2 - 4, '#030516');
      for (let i = 2; i < body.length; i++) {
        const x = delta(body[i][0] - cx), y = delta(body[i][1] - cy);
        const r = 3.3 + .5 * Math.sin(now / 110 - i / 2);
        dot(x, y, r, colour);
        if (p.boosting) dot(x, y, r * .68, '#fff');
      }
      ctx.save();
      ctx.translate(delta(body[0][0] - cx), delta(body[0][1] - cy));
      ctx.rotate(p.angle);
      dot(0, 0, RADIUS, colour);
      dot(0, 0, RADIUS - 2, '#030516');
      for (const side of [-1, 1]) dot(4, side * 4, 2.45, colour);
      if (p === me) {
        helmet(colour, p.boosting);
        const tip = p.boosting ? 47 : 33;
        const beam = ctx.createLinearGradient(14, 0, tip, 0);
        beam.addColorStop(0, '#67fbff'); beam.addColorStop(1, '#00baff00');
        ctx.fillStyle = beam;
        ctx.beginPath(); ctx.moveTo(15, -3); ctx.lineTo(tip, 0); ctx.lineTo(15, 3); ctx.fill();
      }
      ctx.restore();
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const { point, colour, start, death } = bursts[i];
      const age = Math.max(0, now - start) / (death ? 600 : 300);
      if (age >= 1) { bursts.splice(i, 1); continue; }
      const x = delta(point[0] - cx), y = delta(point[1] - cy);
      if (Math.abs(x) > halfW + 90 || Math.abs(y) > halfH + 90) continue;
      ctx.globalAlpha = 1 - age;
      dot(x, y, (death ? 20 : 8) * (1 - age), '#fff');
      for (let j = 0; j < 10; j++) {
        const reach = (death ? 82 : 28) * Math.sqrt(age) * (.7 + .3 * (j % 2));
        dot(x + Math.cos(j * 2.4) * reach, y + Math.sin(j * 2.4) * reach, (1 - age) * 5, colour);
      }
    }
    ctx.globalAlpha = 1;

    const size = Math.min(130, w * .22, h * .22);
    ctx.setTransform(dpr, 0, 0, dpr, 16 * dpr, (h - size - 24) * dpr);
    ctx.fillStyle = '#02061488';
    ctx.lineWidth = 1.4; ctx.strokeStyle = '#82cfffaa';
    ctx.beginPath(); ctx.roundRect(0, 0, size, size, 14); ctx.fill(); ctx.stroke();
    const ratio = (size - 12) / SIZE;
    ctx.translate(6, 6);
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
      for (const p of next.players) {
        const before = previous?.players.find(old => old.id === p.id);
        if (!before?.alive || (p.alive && (p.id !== id || p.score <= before.score))) continue;
        if (p.alive) {
          bursts.push({ point: p.body[0], colour: p.colour, start: received, death: false });
        } else {
          for (let i = 0; i < before.body.length; i += 4) {
            bursts.push({ point: before.body[i], colour: p.colour, start: received, death: true });
          }
        }
      }
      if (bursts.length > 256) bursts.splice(0, bursts.length - 256);
      if (!frame) frame = requestAnimationFrame(paint);
    },
    stop() {
      cancelAnimationFrame(frame);
      bursts.length = 0;
      frame = 0;
      previous = state = undefined;
    },
  };
}
