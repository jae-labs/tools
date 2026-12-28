import { face, segment } from './snake-art.ts';
import { suits, styleId } from '../../shared/snake-styles.ts';
import { POWERS, type Snake, radius, orbColour, orbColours, type Power, SIZE, RADIUS, START_LENGTH, TICK_MS, delta, type GameState, type Position } from '../../shared/snake.ts';
import { DEFAULT_BACKGROUND_ID, getBackground, type BackgroundId } from './snake-backgrounds.ts';

export const effects = {
  vision: { name: 'Wide View', colour: '#b997ff', icon: 'M-14 0 Q0 -19 14 0 Q0 19 -14 0 Z M4 0 A4 4 0 1 1 -4 0 A4 4 0 1 1 4 0' },
  shield: { name: 'Shield', colour: '#41eaff', icon: 'M0 -13 L11 -9 V-1 Q11 8 0 14 Q-11 8 -11 -1 V-9 Z M-5 0 L-1 4 L6 -4' },
  giant: { name: 'Giant', colour: '#ffe64c', icon: 'M-11 1 L0 -10 L11 1 M-11 11 L0 0 L11 11' },
  magnet: { name: 'Super Magnet', colour: '#ff59a7', icon: 'M-11 -11 V2 A11 11 0 0 0 11 2 V-11 H4 V2 A4 4 0 0 1 -4 2 V-11 Z M-11 -4 H-4 M4 -4 H11' },
};
const tau = Math.PI * 2;
const RADAR_RANGE = 960;
const CLOSE_THREAT_RANGE = 380;
const ORB_SPRITE_SIZE = 64;
const ORB_SPRITE_RADIUS = 10;
const ORB_SPRITE_SCALE = ORB_SPRITE_SIZE / (ORB_SPRITE_RADIUS * 2); // 3.2
type Explosion = { x: number; y: number; colour: string; accent: string; start: number; scale: number; nodes: Position[] };

export function createRenderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const patternCache = new Map<BackgroundId, CanvasPattern>();
  const effectPaths = new Map<Power, Path2D>();
  const orbSprites = new Map<string, HTMLCanvasElement>();
  let bgId: BackgroundId = DEFAULT_BACKGROUND_ID;
  const getEffectPath = (kind: Power) => {
    let p = effectPaths.get(kind);
    if (!p) {
      p = new Path2D(effects[kind].icon);
      effectPaths.set(kind, p);
    }
    return p;
  };
  const getOrbSprite = (colour: string) => {
    let sprite = orbSprites.get(colour);
    if (sprite) return sprite;
    if (typeof document === 'undefined') return null;
    sprite = document.createElement('canvas');
    sprite.width = ORB_SPRITE_SIZE;
    sprite.height = ORB_SPRITE_SIZE;
    const g = sprite.getContext('2d');
    if (!g) return null;
    const c = ORB_SPRITE_SIZE / 2;
    const r = ORB_SPRITE_RADIUS;
    const light = g.createRadialGradient(c, c, 0, c, c, r * 3);
    light.addColorStop(0, colour);
    light.addColorStop(.4, colour + '66');
    light.addColorStop(1, colour + '00');
    g.fillStyle = light;
    g.beginPath();
    g.arc(c, c, r * 3, 0, tau);
    g.fill();
    const glass = g.createRadialGradient(c - r * .32, c - r * .38, 0, c, c, r);
    glass.addColorStop(0, '#fff');
    glass.addColorStop(.48, colour);
    glass.addColorStop(.84, colour + 'a0');
    glass.addColorStop(1, '#fff');
    g.fillStyle = glass;
    g.beginPath();
    g.arc(c, c, r, 0, tau);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(c - r * .35, c - r * .4, r * .21, 0, tau);
    g.fill();
    orbSprites.set(colour, sprite);
    return sprite;
  };
  for (const colour of orbColours) getOrbSprite(colour);
  const getPattern = (id: BackgroundId) => {
    let pattern = patternCache.get(id);
    if (!pattern) {
      pattern = getBackground(id).buildTile(ctx);
      patternCache.set(id, pattern);
    }
    return pattern;
  };
  const bursts: { point: Position; colour: string; start: number; death: boolean }[] = [];
  const explosions: Explosion[] = [];
  let shakeStart = 0;
  let shakePower = 0;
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

  function star(x: number, y: number, r: number, rot: number, colour: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = colour;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const len = i % 2 === 0 ? r : r * 0.34;
      const a = i * Math.PI / 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * len, Math.sin(a) * len);
      else ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const flashes: { kind: Power; id: string; start: number }[] = [];

  function orb(x: number, y: number, r: number, colour: string) {
    const sprite = getOrbSprite(colour);
    if (sprite) {
      const half = r * ORB_SPRITE_SCALE;
      ctx.drawImage(sprite, x - half, y - half, half * 2, half * 2);
      return;
    }
    const light = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
    light.addColorStop(0, colour); light.addColorStop(.4, colour + '66'); light.addColorStop(1, colour + '00');
    dot(x, y, r * 3, light);
    const glass = ctx.createRadialGradient(x - r * .32, y - r * .38, 0, x, y, r);
    glass.addColorStop(0, '#fff'); glass.addColorStop(.48, colour);
    glass.addColorStop(.84, colour + 'a0'); glass.addColorStop(1, '#fff');
    dot(x, y, r, glass);
    dot(x - r * .35, y - r * .4, r * .21, '#fff');
  }

  function capsule(x: number, y: number, kind: Power, now: number) {
    const { colour } = effects[kind];
    ctx.save();
    ctx.translate(x, y);
    const r = 28 + Math.sin(now / 310 + x / 75);
    const bubble = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    bubble.addColorStop(0, '#080824'); bubble.addColorStop(.7, '#211633');
    bubble.addColorStop(.95, colour + 'aa'); bubble.addColorStop(1, '#fff');
    ctx.shadowColor = colour; ctx.shadowBlur = 12;
    dot(0, 0, r, bubble);
    ctx.strokeStyle = colour; ctx.lineWidth = 3.5; ctx.lineJoin = ctx.lineCap = 'round';
    ctx.stroke(getEffectPath(kind));
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r - 5, 3.65, 4.36); ctx.stroke();
    ctx.rotate(now / 900);
    dot(r + 4, 0, 2.4, '#fff'); dot(-r - 4, 0, 2.4, colour);
    ctx.restore();
  }

  function creature(p: Pick<Snake, 'body' | 'colour' | 'look' | 'length' | 'angle' | 'boosting'> & Partial<Snake>,
    cx: number, cy: number, halfW: number, halfH: number, now: number) {
    const { colour, body } = p;
    const spawning = (p.spawning ?? 0) > 0;
    if (spawning) {
      ctx.save();
      ctx.globalAlpha = 0.42 + 0.22 * Math.sin(now / ((p.spawning ?? 0) <= 20 ? 55 : 95));
    }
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
    const stroke = (width: number, ink: string | CanvasGradient) => {
      ctx.lineWidth = width; ctx.strokeStyle = ink; ctx.stroke(trail);
    };
    const size = radius(p);
    const suit = suits[styleId(p.look)];
    const shield = !!p.powers?.shield;
    const phase = now / (p.boosting ? 68 : 230);
    const pulse = .5 + .5 * Math.sin(phase);
    const rim = p.powers?.giant ? '#ffe54c' : shield ? '#93faff' : colour;
    stroke(size * (p.boosting ? 4 : 3.1) + pulse * 6, rim + '18');
    stroke(size * 2.5 + pulse * 5, rim + (p.boosting ? '66' : '30'));
    const width = size * (suit.pattern === 'pearl' ? 1.55 : 2);
    stroke(width + 2, '#0c0924');
    stroke(width, rim);
    if (shield) {
      // Repeat a moving, high-contrast sky and horizon reflection down the spine.
      const bands = Math.ceil(Math.hypot(halfW, halfH) / 42);
      const offset = now % 1200 / 1200 * 2 * (halfW ** 2 + halfH ** 2) / (bands * halfW);
      const chrome = ctx.createLinearGradient(-halfW - offset, -halfH, halfW - offset, halfH);
      for (let i = 0; i < bands; i++) {
        ['#436488','#b3defc','#ffffff','#263b67','#eefaff','#7995c2'].forEach((c,j) =>
          chrome.addColorStop((i + j / 6) / bands, c));
      }
      stroke(width - 3, chrome);
    } else {
      stroke(width - 3, '#121030');
      stroke(width - 5, colour + '88');
    }
    const step = Math.max(2, Math.round(size / (p.boosting ? 7 : 6)));
    for (let i = body.length - 1; i >= 1; i--) {
      const x = delta(body[i][0] - cx), y = delta(body[i][1] - cy);
      if (Math.abs(x) > halfW + 76 || Math.abs(y) > halfH + 76) continue;
      const wave = .5 + .5 * Math.sin(phase - i * .55);
      dot(x, y, size * (.42 + .24 * wave), shield ? '#ffffff33' : colour + '55');
      if (i % step) continue;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(Math.atan2(delta(body[i-1][1] - body[i][1]), delta(body[i-1][0] - body[i][0])));
      ctx.scale(size / RADIUS, size / RADIUS);
      segment(ctx, suit, wave, shield);
      if (p.length >= 100 || p.powers?.giant) {
        for (const sign of [-1,1]) dot(0, sign * 10, 2, p.powers?.giant ? '#ffe54c' : '#ffffffdd');
      }
      ctx.restore();
    }
    ctx.save();
    ctx.translate(delta(body[0][0] - cx), delta(body[0][1] - cy));
    if (p.powers?.magnet) {
      for (let i = 0; i < 3; i++) {
        const t = (now / 1200 + i / 3) % 1;
        ctx.strokeStyle = '#ff59a7'; ctx.lineWidth = 2; ctx.globalAlpha = Math.sin(t * Math.PI) * .75;
        ctx.beginPath(); ctx.arc(0, 0, size + 96 * (1 - t), t * tau, t * tau + 4.5); ctx.stroke();
      }
      ctx.globalAlpha = spawning ? 0.42 + 0.22 * Math.sin(now / ((p.spawning ?? 0) <= 20 ? 55 : 95)) : 1;
    }
    if (p.powers?.vision) {
      ctx.save(); ctx.rotate(p.angle);
      const scan = ctx.createRadialGradient(0,0,10,0,0,125);
      scan.addColorStop(0,'#bf84ff88'); scan.addColorStop(1,'#be77ff00');
      ctx.fillStyle = scan;
      ctx.beginPath(); ctx.moveTo(0,0); ctx.arc(0,0,125,-.65,.65); ctx.fill();
      ctx.strokeStyle = '#debaff99'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0,0,60 + pulse * 30,-.55,.55); ctx.stroke(); ctx.restore();
    }
    ctx.scale(size / RADIUS, size / RADIUS);
    if (spawning) {
      ctx.save();
      ctx.rotate(now / 450);
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = '#79f8ffcc';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 27, 0, tau);
      ctx.stroke();
      ctx.restore();
    }
    if (shield) {
      dot(0, 0, 26, '#41eaff33');
      ctx.strokeStyle = '#8affff'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.rotate(p.angle);
    ctx.save();
    ctx.rotate(-Math.PI / 2);
    face(ctx, suit, now, shield);
    ctx.restore();
    ctx.restore();
    if (spawning) ctx.restore();
  }

  let zoom = 1, lastPaint = 0;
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
      // Interpolate on the shortest arc, including turns across the ±π seam.
      const turn = p.angle - before.angle;
      const angle = before.angle + Math.atan2(Math.sin(turn), Math.cos(turn)) * t;
      return { ...p, angle, body: p.body.map(([x, y], i): Position => {
        const [a, b] = before.body[Math.min(i, before.body.length - 1)];
        return [a + delta(x - a) * t, b + delta(y - b) * t];
      }) };
    });
    const me = players.find(p => p.id === playerId);
    if (!me) return;
    const [cx, cy] = me.body[0];
    const desired = me.alive && me.powers?.vision ? .69 : 1;
    zoom += (desired - zoom) * (1 - Math.exp(-Math.max(0, now - lastPaint) / 190));
    lastPaint = now;
    const scale = Math.min(Math.min(1.35, Math.max(.68, Math.min(w, h) / 840)) * zoom, 2600 / Math.max(w, h));
    const halfW = w / scale / 2, halfH = h / scale / 2;
    const bg = getBackground(bgId);
    let shakeX = 0, shakeY = 0;
    if (!reducedMotion && shakeStart > 0) {
      const dt = now - shakeStart;
      if (dt < 340) {
        const decay = 1 - dt / 340;
        const mag = shakePower * decay * decay;
        shakeX = Math.sin(now * 0.085) * mag;
        shakeY = Math.cos(now * 0.115) * mag;
      } else {
        shakeStart = 0;
      }
    }
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, w * dpr / 2 + shakeX * dpr, h * dpr / 2 + shakeY * dpr);
    ctx.save();
    ctx.translate(-cx, -cy);
    ctx.fillStyle = getPattern(bg.id);
    ctx.fillRect(cx - halfW, cy - halfH, halfW * 2, halfH * 2);
    ctx.restore();
    const fog = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.hypot(halfW, halfH));
    fog.addColorStop(0, bg.fog[0]);
    fog.addColorStop(.72, bg.fog[1]);
    fog.addColorStop(1, bg.fog[2]);
    ctx.fillStyle = fog;
    ctx.fillRect(-halfW, -halfH, halfW * 2, halfH * 2);
    bg.ambient(ctx, now, cx, cy, halfW, halfH, dot);
    for (const [a, b] of state.food) {
      const x = delta(a - cx), y = delta(b - cy);
      if (Math.abs(x) > halfW + 20 || Math.abs(y) > halfH + 20) continue;
      orb(x, y, 6.5 + (a % 3) + Math.sin(now / 310 + a) * .75, orbColour(a, b));
    }
    const lastFood = new Map(previous?.movingFood?.map(d => [d[0], d]));
    for (const [id, a, b, colour, fromX, fromY] of state.movingFood ?? []) {
      lastFood.delete(id);
      const dx = delta(a - fromX), dy = delta(b - fromY);
      const x = delta(a - cx - dx * (1 - t)), y = delta(b - cy - dy * (1 - t));
      for (let i = 1; i <= 5; i++) dot(x - dx * i / 5, y - dy * i / 5, 6 - i, colour + '88');
      orb(x, y, 8, colour);
    }
    // Finish the final hop into the collecting head between server updates.
    for (const [, a, b, colour] of lastFood.values()) {
      const collector = state.players.find(p => p.alive && p.score > (old.get(p.id)?.score ?? p.score)
        && Math.hypot(delta(p.body[0][0] - a), delta(p.body[0][1] - b)) < 32);
      if (!collector || t >= 1) continue;
      const [x, y] = collector.body[0];
      orb(delta(a - cx + delta(x - a) * t), delta(b - cy + delta(y - b) * t), 8 - 6 * t, colour);
    }
    for (const item of state.pickups ?? []) {
      const x = delta(item.x - cx), y = delta(item.y - cy);
      if (Math.abs(x) < halfW + 44 && Math.abs(y) < halfH + 44) capsule(x, y, item.kind, now);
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
    for (const p of players) if (p.alive) creature(p, cx, cy, halfW, halfH, now);
    for (let i = flashes.length - 1; i >= 0; i--) {
      const { id, kind, start } = flashes[i];
      const age = Math.max(0, now - start) / 800;
      const player = players.find(p => p.id === id);
      if (age >= 1 || !player?.alive) { flashes.splice(i, 1); continue; }
      const [x,y] = player.body[0];
      ctx.save();
      ctx.translate(delta(x - cx), delta(y - cy));
      ctx.globalAlpha = 1 - age;
      const { colour } = effects[kind];
      ctx.strokeStyle = colour; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 25 + 95 * Math.sqrt(age), 0, tau); ctx.stroke();
      for (let j = 0; j < 16; j++) {
        const a = j * tau / 16 + age * 2;
        const r = 85 * (1 - age) + 10;
        dot(Math.cos(a) * r, Math.sin(a) * r, 3, colour);
      }
      ctx.translate(0, -50 - age * 55);
      ctx.stroke(getEffectPath(kind));
      ctx.restore();
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const { point, colour, start, death } = bursts[i];
      const age = Math.max(0, now - start) / (death ? 600 : 300);
      if (age >= 1) { bursts.splice(i, 1); continue; }
      const x = delta(point[0] - cx), y = delta(point[1] - cy);
      if (Math.abs(x) > halfW + 90 || Math.abs(y) > halfH + 90) continue;
      ctx.globalAlpha = 1 - age;
      dot(x, y, (death ? 22 : 8) * (1 - age), '#fff');
      for (let j = 0; j < 10; j++) {
        const reach = (death ? 92 : 28) * Math.sqrt(age) * (.7 + .3 * (j % 2));
        dot(x + Math.cos(j * 2.4) * reach, y + Math.sin(j * 2.4) * reach, (1 - age) * (death ? 5.5 : 5), colour);
      }
    }
    ctx.globalAlpha = 1;
    for (let i = explosions.length - 1; i >= 0; i--) {
      const exp = explosions[i];
      const elapsed = Math.max(0, now - exp.start);
      const age = elapsed / 1050;
      if (age >= 1) { explosions.splice(i, 1); continue; }

      // Staggered chain-pop blasts along the dying snake's body.
      for (let n = 0; n < exp.nodes.length; n++) {
        const nodeAge = (elapsed - n * 14) / 560;
        if (nodeAge < 0 || nodeAge >= 1) continue;
        const nx = delta(exp.nodes[n][0] - cx), ny = delta(exp.nodes[n][1] - cy);
        if (Math.abs(nx) > halfW + 100 || Math.abs(ny) > halfH + 100) continue;
        ctx.globalAlpha = 1 - nodeAge;
        dot(nx, ny, 28 * (1 - nodeAge), '#fff9cf');
        ctx.strokeStyle = n % 2 === 0 ? exp.colour : exp.accent;
        ctx.lineWidth = 3.2 * (1 - nodeAge);
        ctx.beginPath();
        ctx.arc(nx, ny, 12 + 46 * Math.sqrt(nodeAge), 0, tau);
        ctx.stroke();
        const reach = 58 * Math.sqrt(nodeAge);
        for (let k = 0; k < 6; k++) {
          const a = k * (tau / 6) + n * 0.7;
          dot(nx + Math.cos(a) * reach, ny + Math.sin(a) * reach, 4.2 * (1 - nodeAge), k % 2 ? '#ffffff' : exp.colour);
        }
      }

      const ex = delta(exp.x - cx), ey = delta(exp.y - cy);
      if (Math.abs(ex) > halfW + 320 * exp.scale || Math.abs(ey) > halfH + 320 * exp.scale) continue;
      const easeOut = 1 - (1 - age) ** 3;

      // White-hot radial core flash.
      if (age < 0.45) {
        const tCore = age / 0.45;
        const rCore = 135 * exp.scale * (0.35 + 0.65 * Math.sqrt(tCore));
        ctx.globalAlpha = 1 - tCore;
        const flash = ctx.createRadialGradient(ex, ey, 0, ex, ey, rCore);
        flash.addColorStop(0, '#ffffff');
        flash.addColorStop(0.32, '#fff38c');
        flash.addColorStop(0.65, exp.colour + 'cc');
        flash.addColorStop(1, exp.colour + '00');
        dot(ex, ey, rCore, flash);
      }

      // Three concentric shockwave rings.
      ctx.globalAlpha = (1 - age) * 0.92;
      ctx.strokeStyle = exp.colour;
      ctx.lineWidth = (1 - age) * 10 * exp.scale;
      ctx.beginPath();
      ctx.arc(ex, ey, (20 + 230 * easeOut) * exp.scale, 0, tau);
      ctx.stroke();

      ctx.globalAlpha = (1 - age) * 0.88;
      ctx.strokeStyle = exp.accent;
      ctx.lineWidth = (1 - age) * 6 * exp.scale;
      ctx.beginPath();
      ctx.arc(ex, ey, (14 + 175 * easeOut) * exp.scale, 0, tau);
      ctx.stroke();

      if (age < 0.65) {
        const tIn = age / 0.65;
        ctx.globalAlpha = (1 - tIn) * 0.95;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = (1 - tIn) * 4.5;
        ctx.beginPath();
        ctx.arc(ex, ey, (10 + 125 * Math.sqrt(tIn)) * exp.scale, 0, tau);
        ctx.stroke();
      }

      // 32 outward sparks and rotated 4-point arcade stars.
      const palette = [exp.colour, exp.accent, '#ffec54', '#ffffff'];
      ctx.globalAlpha = 1 - age;
      for (let j = 0; j < 32; j++) {
        const angle = j * (tau / 32) + Math.sin(j * 1.9 + exp.x * 0.01) * 0.14;
        const speed = (90 + ((j * 53) % 186)) * exp.scale;
        const dist = speed * easeOut;
        const px = ex + Math.cos(angle) * dist;
        const py = ey + Math.sin(angle) * dist;
        const col = palette[j % palette.length];
        if (j % 3 === 0) {
          star(px, py, (11 + (j % 4) * 2.4) * (1 - age * 0.72) * Math.min(1.4, exp.scale), angle + age * 4.5, col);
        } else {
          dot(px, py, (6.5 + (j % 3) * 1.8) * (1 - age * 0.8) * Math.min(1.3, exp.scale), col);
        }
      }
    }
    ctx.globalAlpha = 1;

    const size = Math.max(106, Math.min(144, Math.min(w, h) * 0.28));
    const r = size / 2;
    const ratio = (r - 6) / RADAR_RANGE;
    const pulse = 0.5 + 0.5 * Math.sin(now / 180);
    let leader: Snake | undefined;
    for (const p of players) {
      if (p.alive && (!leader || p.score > leader.score)) leader = p;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 16 * dpr, (h - size - 20) * dpr);
    ctx.save();
    ctx.beginPath();
    ctx.arc(r, r, r, 0, tau);
    ctx.fillStyle = '#030816b8';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#79d8ffbb';
    ctx.stroke();

    // Inner range rings and subtle crosshair centered on the player.
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#79d8ff2c';
    ctx.beginPath();
    ctx.arc(r, r, r * 0.38, 0, tau);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r, r, r * 0.7, 0, tau);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r - r * 0.9, r);
    ctx.lineTo(r + r * 0.9, r);
    ctx.moveTo(r, r - r * 0.9);
    ctx.lineTo(r, r + r * 0.9);
    ctx.stroke();

    const distant: { angle: number; colour: string }[] = [];
    ctx.save();
    ctx.beginPath();
    ctx.arc(r, r, r - 2, 0, tau);
    ctx.clip();
    ctx.translate(r, r);

    for (const p of players) {
      if (!p.alive || p === me) continue;
      const dx = delta(p.body[0][0] - cx);
      const dy = delta(p.body[0][1] - cy);
      const dist = Math.hypot(dx, dy);
      if (dist > RADAR_RANGE) {
        distant.push({ angle: Math.atan2(dy, dx), colour: p.colour });
        continue;
      }

      // Draw nearby opponent trail segments, splitting cleanly across wrap jumps.
      ctx.beginPath();
      let prevX = Infinity;
      let prevY = Infinity;
      for (let i = 0; i < p.body.length; i++) {
        const bx = delta(p.body[i][0] - cx);
        const by = delta(p.body[i][1] - cy);
        if (Math.hypot(bx, by) > RADAR_RANGE + 140) {
          prevX = Infinity;
          continue;
        }
        const sx = bx * ratio;
        const sy = by * ratio;
        if (prevX === Infinity || Math.abs(bx - prevX) > SIZE / 2 || Math.abs(by - prevY) > SIZE / 2) {
          ctx.moveTo(sx, sy);
        } else {
          ctx.lineTo(sx, sy);
        }
        prevX = bx;
        prevY = by;
      }
      ctx.strokeStyle = p.colour + '66';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      const hx = dx * ratio;
      const hy = dy * ratio;
      if (dist < CLOSE_THREAT_RANGE) {
        dot(hx, hy, 5.5 + 2.5 * pulse, p.colour + '55');
      }
      if (p === leader) {
        ctx.beginPath();
        ctx.arc(hx, hy, (p.bot ? 3 : 3.8) + 2.2, 0, tau);
        ctx.strokeStyle = '#ffea54';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      const headRadius = p.bot ? 3 : 3.8;
      dot(hx, hy, headRadius + 0.9, '#020614cc');
      dot(hx, hy, headRadius, p.colour);
      ctx.strokeStyle = p.colour;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx + Math.cos(p.angle) * (headRadius + 3.2), hy + Math.sin(p.angle) * (headRadius + 3.2));
      ctx.stroke();
    }

    // Player center marker with directional chevron.
    dot(0, 0, 5.5, '#020614dd');
    dot(0, 0, 4, '#ffffff');
    ctx.save();
    ctx.rotate(me.angle);
    ctx.fillStyle = '#00f6ff';
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(3, -3.4);
    ctx.lineTo(4.6, 0);
    ctx.lineTo(3, 3.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();

    // Distant opponent directional blips along the outer radar rim.
    for (const blip of distant) {
      const bx = r + Math.cos(blip.angle) * (r - 3.5);
      const by = r + Math.sin(blip.angle) * (r - 3.5);
      dot(bx, by, 2.2, blip.colour + 'cc');
    }
    ctx.restore();
  }

  return {
    setBackground(next: BackgroundId) {
      bgId = getBackground(next).id;
    },
    preview(look: number, now: number) {
      ctx.setTransform(3, 0, 0, 3, 360, 120);
      ctx.clearRect(-120, -40, 240, 80);
      const bg = getBackground(bgId);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-118, -38, 236, 76, 14);
      ctx.clip();
      const scroll = now * 0.025;
      ctx.save();
      ctx.translate(-scroll, 0);
      ctx.fillStyle = getPattern(bg.id);
      ctx.fillRect(scroll - 120, -40, 240, 80);
      ctx.restore();
      const vignette = ctx.createRadialGradient(0, 0, 18, 0, 0, 130);
      vignette.addColorStop(0, bg.fog[0]);
      vignette.addColorStop(0.75, bg.fog[1]);
      vignette.addColorStop(1, bg.fog[2]);
      ctx.fillStyle = vignette;
      ctx.fillRect(-120, -40, 240, 80);
      const body: Position[] = Array.from({ length: 20 }, (_, i) =>
        [76 - i * 8, 11 * Math.sin(i / 2.8 + now / 530)]);
      const angle = Math.atan2(body[0][1] - body[1][1], body[0][0] - body[1][0]);
      for (let i = 0; i < 3; i++) {
        const t = (now / 1700 + i / 3) % 1;
        orb(119 - t * 31, body[0][1] + Math.sin(t * Math.PI) * 5, 4 - t * 2, '#ffec56');
      }
      creature({ look, body, angle, colour: suits[look].colour, length: 20, boosting: false }, 0, 0, 120, 40, now);
      ctx.restore();
    },
    update(next: GameState, id: string) {
      playerId = id;
      previous = state;
      state = next;
      received = performance.now();
      const me = next.players.find(p => p.id === id);
      for (const p of next.players) {
        const before = previous?.players.find(old => old.id === p.id);
        if (before?.alive && p.alive) {
          for (const kind of POWERS) {
            if ((p.powers?.[kind] ?? 0) > (before.powers?.[kind] ?? 0)) flashes.push({ id: p.id, kind, start: received });
          }
        }
        if (!before?.alive || (p.alive && (p.id !== id || p.score <= before.score))) continue;
        if (p.alive) {
          bursts.push({ point: p.body[0], colour: p.colour, start: received, death: false });
        } else {
          const snakeLen = before.length ?? before.body.length;
          const scale = Math.min(2.2, 1 + Math.max(0, snakeLen - START_LENGTH) / 140);
          const accent = suits[styleId(before.look)].accent || '#ffec54';
          const nodeCount = Math.min(24, before.body.length);
          const nodes: Position[] = [];
          for (let n = 0; n < nodeCount; n++) {
            nodes.push(before.body[Math.round(n * (before.body.length - 1) / Math.max(1, nodeCount - 1))]);
          }
          explosions.push({ x: before.body[0][0], y: before.body[0][1], colour: p.colour, accent, start: received, scale, nodes });
          if (!reducedMotion) {
            if (p.id === id) {
              shakeStart = received;
              shakePower = 13 * Math.min(1.4, scale);
            } else if (me && Math.hypot(delta(before.body[0][0] - me.body[0][0]), delta(before.body[0][1] - me.body[0][1])) < 700) {
              shakeStart = received;
              shakePower = 8 * Math.min(1.4, scale);
            }
          }
          for (let i = 0; i < before.body.length; i += 3) {
            bursts.push({ point: before.body[i], colour: p.colour, start: received, death: true });
          }
        }
      }
      if (bursts.length > 256) bursts.splice(0, bursts.length - 256);
      if (explosions.length > 20) explosions.splice(0, explosions.length - 20);
      if (!frame) frame = requestAnimationFrame(paint);
    },
    stop() {
      cancelAnimationFrame(frame);
      zoom = 1; lastPaint = 0;
      flashes.length = 0;
      bursts.length = 0;
      explosions.length = 0;
      shakeStart = 0;
      shakePower = 0;
      frame = 0;
      previous = state = undefined;
    },
  };
}
