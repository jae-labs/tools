import { delta } from '../../shared/snake.ts';

export type BackgroundId =
  | 'cyber'
  | 'hearts'
  | 'space'
  | 'jungle'
  | 'retro'
  | 'honeycomb'
  | 'ocean'
  | 'slate';

export type DotFn = (x: number, y: number, r: number, colour: string | CanvasGradient) => void;

export interface ArenaBackground {
  id: BackgroundId;
  name: string;
  swatch: string;
  accent: string;
  tileWidth: number;
  tileHeight: number;
  fog: [string, string, string];
  buildTile: (ctx: CanvasRenderingContext2D) => CanvasPattern;
  ambient: (
    ctx: CanvasRenderingContext2D,
    now: number,
    cx: number,
    cy: number,
    halfW: number,
    halfH: number,
    dot: DotFn,
  ) => void;
}

export const DEFAULT_BACKGROUND_ID: BackgroundId = 'cyber';

const tau = Math.PI * 2;

function createPatternTile(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  draw: (g: CanvasRenderingContext2D) => void,
): CanvasPattern {
  const tile = document.createElement('canvas');
  tile.width = width * 2;
  tile.height = height * 2;
  const g = tile.getContext('2d')!;
  g.scale(2, 2);
  draw(g);
  const pattern = ctx.createPattern(tile, 'repeat')!;
  pattern.setTransform(new DOMMatrix().scale(0.5));
  return pattern;
}

function drawHeart(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  fill: string | CanvasGradient,
  stroke?: string,
) {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  g.beginPath();
  g.moveTo(0, 0.38);
  g.bezierCurveTo(-0.5, 0.05, -0.58, -0.4, -0.26, -0.44);
  g.bezierCurveTo(-0.08, -0.46, 0, -0.28, 0, -0.18);
  g.bezierCurveTo(0, -0.28, 0.08, -0.46, 0.26, -0.44);
  g.bezierCurveTo(0.58, -0.4, 0.5, 0.05, 0, 0.38);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = 0.035;
    g.stroke();
  }
  g.restore();
}

export const BACKGROUNDS: readonly ArenaBackground[] = [
  {
    id: 'cyber',
    name: 'Cyber Hex',
    swatch: 'radial-gradient(circle at 35% 35%, #65faff88, #3d217f 55%, #07071a)',
    accent: '#65faff',
    tileWidth: 240,
    tileHeight: 144,
    fog: ['#00dfff0c', '#6211a329', '#010414ba'],
    buildTile(ctx) {
      // A seamless tile in world coordinates keeps the mesh aligned at both wrap seams.
      return createPatternTile(ctx, 240, 144, (g) => {
        g.fillStyle = '#07071a';
        g.fillRect(0, 0, 240, 144);
        for (let y = 0; y < 144; y += 4) {
          for (let x = 0; x < 240; x += 4) {
            g.fillStyle = (x + y) % 12 ? '#ab79ff16' : '#65faff29';
            g.beginPath();
            g.arc(x + 1 + (y % 8) / 2, y + 2, 0.95, 0, tau);
            g.fill();
          }
        }
        g.lineCap = 'round';
        g.lineWidth = 1.4;
        g.setLineDash([22, 3, 5, 3, 2, 6]);
        g.strokeStyle = '#9252ff59';
        for (let col = -1; col <= 2; col++) {
          for (let row = -1; row <= 1; row++) {
            const x = col * 120;
            const y = row * 144 + Math.abs(col % 2) * 72;
            g.beginPath();
            g.moveTo(x - 80, y);
            g.lineTo(x - 40, y - 72);
            g.lineTo(x + 40, y - 72);
            g.lineTo(x + 80, y);
            g.stroke();
          }
        }
        // Etched traces and isolated lit contacts on the hex panels.
        g.setLineDash([]);
        for (const [x, y, colour] of [
          [120, 72, '#00eaff'],
          [0, 0, '#ff38c8'],
          [240, 144, '#ff38c8'],
        ] as const) {
          g.save();
          g.translate(x, y);
          g.strokeStyle = colour + '42';
          g.lineWidth = 1;
          for (const side of [-1, 1]) {
            g.rotate(Math.PI);
            g.beginPath();
            g.moveTo(-65, 0);
            g.lineTo(-34, -56);
            g.lineTo(-4, -56);
            g.lineTo(4, -48);
            g.lineTo(22, -48);
            g.stroke();
            g.fillStyle = colour + '88';
            g.fillRect(20, -50, 4, 4);
            if (side > 0) {
              g.fillStyle = colour + '55';
              for (let i = 0; i < 3; i++) g.fillRect(15 + i * 6, 60, 3, 5);
            }
          }
          g.restore();
        }
      });
    },
    ambient(ctx, now, cx, cy, w, h, dot) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const x = w * Math.sin(now / 9400 + i * 2);
        const y = h * Math.cos(now / 7100 + i * 3);
        const r = Math.max(w, h) * 0.95;
        const light = ctx.createRadialGradient(x, y, 0, x, y, r);
        light.addColorStop(0, ['#00dfff20', '#fb12892a', '#7145ff33'][i]);
        light.addColorStop(1, '#00000000');
        dot(x, y, r, light);
      }
      // Slow constellation layer behind the faster circuit dust.
      for (let i = 0; i < 32; i++) {
        const x = delta(i * 761 - cx + now * 0.004);
        const y = delta(i * 389 - cy);
        if (Math.abs(x) > w + 110 || Math.abs(y) > h + 110) continue;
        ctx.globalAlpha = 0.17 + 0.09 * Math.sin(i + now / 1200);
        ctx.strokeStyle = '#80dfff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let j = 0; j < 5; j++) ctx.lineTo(x + j * 26, y + Math.sin(i + j * 1.8) * 28);
        ctx.stroke();
        for (let j = 0; j < 5; j++) {
          const u = x + j * 26;
          const v = y + Math.sin(i + j * 1.8) * 28;
          ctx.fillStyle = '#dcfcff';
          ctx.fillRect(u - 3, v, 7, 1);
          ctx.fillRect(u, v - 3, 1, 7);
        }
      }
      for (let i = 0; i < 380; i++) {
        const x = delta(i * 587 - cx + now * 0.012);
        const y = delta(i * i * 73 - cy - now * 0.005);
        if (Math.abs(x) > w || Math.abs(y) > h) continue;
        ctx.globalAlpha = 0.3 + 0.22 * Math.sin(i + now / 450);
        ctx.fillStyle = i % 2 ? '#ee84ff' : '#59faff';
        ctx.fillRect(x, y, i % 11 ? 2 : 11, 1.6);
      }
      ctx.restore();
    },
  },
  {
    id: 'hearts',
    name: 'Sweet Hearts',
    swatch: 'radial-gradient(circle at 35% 30%, #ff99cc, #b83276 58%, #2a0f28)',
    accent: '#ff7ec4',
    tileWidth: 180,
    tileHeight: 180,
    fog: ['#ff88c214', '#6d164933', '#160615b8'],
    buildTile(ctx) {
      return createPatternTile(ctx, 180, 180, (g) => {
        g.fillStyle = '#2a0f28';
        g.fillRect(0, 0, 180, 180);

        const paintGlossyHeart = (hx: number, hy: number, size: number) => {
          const grad = g.createRadialGradient(
            hx - size * 0.14,
            hy - size * 0.22,
            size * 0.05,
            hx,
            hy,
            size * 0.62,
          );
          grad.addColorStop(0, '#ffb8dc66');
          grad.addColorStop(0.55, '#ff5aa63d');
          grad.addColorStop(1, '#c427712b');
          drawHeart(g, hx, hy, size, grad, '#ff9bd036');

          // Subtle glossy blush eyes and smile keep contrast low behind snakes.
          g.save();
          g.translate(hx, hy);
          g.fillStyle = '#ff99cc2a';
          g.beginPath();
          g.ellipse(-size * 0.19, size * 0.02, size * 0.075, size * 0.042, 0, 0, tau);
          g.ellipse(size * 0.19, size * 0.02, size * 0.075, size * 0.042, 0, 0, tau);
          g.fill();
          g.fillStyle = '#22082066';
          g.beginPath();
          g.arc(-size * 0.13, -size * 0.09, size * 0.052, 0, tau);
          g.arc(size * 0.13, -size * 0.09, size * 0.052, 0, tau);
          g.fill();
          g.fillStyle = '#ffd6ec66';
          g.beginPath();
          g.arc(-size * 0.145, -size * 0.11, size * 0.02, 0, tau);
          g.arc(size * 0.115, -size * 0.11, size * 0.02, 0, tau);
          g.fill();
          g.strokeStyle = '#22082066';
          g.lineWidth = Math.max(1, size * 0.026);
          g.lineCap = 'round';
          g.beginPath();
          g.arc(0, -size * 0.015, size * 0.075, 0.2, Math.PI - 0.2);
          g.stroke();
          g.restore();
        };

        // Main offset heart grid with seamless wrap duplicates on edges.
        paintGlossyHeart(90, 90, 82);
        paintGlossyHeart(0, 0, 56);
        paintGlossyHeart(180, 0, 56);
        paintGlossyHeart(0, 180, 56);
        paintGlossyHeart(180, 180, 56);

        // Small coral/pink accent hearts tucked between the main tiles.
        for (const [x, y, s, c] of [
          [90, 16, 20, '#ff8ab840'],
          [90, 164, 20, '#ff8ab840'],
          [16, 90, 18, '#ff77aa36'],
          [164, 90, 18, '#ff77aa36'],
          [46, 46, 14, '#ffa6d438'],
          [134, 134, 14, '#ffa6d438'],
          [134, 46, 12, '#ff6ea834'],
          [46, 134, 12, '#ff6ea834'],
        ] as const) {
          drawHeart(g, x, y, s, c);
        }
      });
    },
    ambient(ctx, now, cx, cy, w, h, dot) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const x = w * 0.7 * Math.sin(now / 8800 + i * 2.1);
        const y = h * 0.7 * Math.cos(now / 6900 + i * 2.6);
        const r = Math.max(w, h) * 0.85;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
        glow.addColorStop(0, ['#ff69b424', '#ff8aa81f', '#d9489922'][i]);
        glow.addColorStop(1, '#00000000');
        dot(x, y, r, glow);
      }
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 42; i++) {
        const x = delta(i * 449 - cx + Math.sin(now / 1800 + i) * 18);
        const y = delta(i * 317 - cy - now * 0.015);
        if (Math.abs(x) > w + 24 || Math.abs(y) > h + 24) continue;
        ctx.globalAlpha = 0.24 + 0.16 * Math.sin(now / 700 + i);
        drawHeart(ctx, x, y, 7 + (i % 4) * 2.5, i % 2 ? '#ff8cc8' : '#ff7b9c');
      }
      ctx.restore();
    },
  },
  {
    id: 'space',
    name: 'Deep Space',
    swatch: 'radial-gradient(circle at 60% 35%, #5b6cff66, #181a4a 55%, #050714)',
    accent: '#8ea8ff',
    tileWidth: 240,
    tileHeight: 240,
    fog: ['#3f6aff0a', '#2414522e', '#01020ac7'],
    buildTile(ctx) {
      return createPatternTile(ctx, 240, 240, (g) => {
        g.fillStyle = '#050714';
        g.fillRect(0, 0, 240, 240);
        for (let i = 0; i < 64; i++) {
          const x = (i * 97 + 19) % 240;
          const y = (i * 173 + 31) % 240;
          const r = i % 11 === 0 ? 1.8 : i % 4 === 0 ? 1.2 : 0.75;
          g.fillStyle =
            i % 9 === 0 ? '#a8cbff99' : i % 7 === 0 ? '#e4b8ff77' : '#ffffff55';
          g.beginPath();
          g.arc(x, y, r, 0, tau);
          g.fill();
        }
        for (const [x, y] of [
          [56, 74],
          [188, 162],
        ] as const) {
          g.fillStyle = '#c9e0ff44';
          g.fillRect(x - 5, y, 11, 1);
          g.fillRect(x, y - 5, 1, 11);
        }
      });
    },
    ambient(ctx, now, cx, cy, w, h, dot) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const x = w * 0.8 * Math.sin(now / 11000 + i * 2.2);
        const y = h * 0.8 * Math.cos(now / 9000 + i * 1.9);
        const r = Math.max(w, h) * 0.9;
        const nebula = ctx.createRadialGradient(x, y, 0, x, y, r);
        nebula.addColorStop(0, ['#3858ff24', '#8d3bff1f', '#00b4ff1a'][i]);
        nebula.addColorStop(1, '#00000000');
        dot(x, y, r, nebula);
      }
      for (let i = 0; i < 160; i++) {
        const x = delta(i * 613 - cx + now * (0.004 + (i % 3) * 0.004));
        const y = delta(i * 401 - cy);
        if (Math.abs(x) > w || Math.abs(y) > h) continue;
        ctx.globalAlpha = 0.32 + 0.36 * Math.sin(now / 520 + i * 1.7);
        dot(x, y, i % 9 === 0 ? 2.1 : 1.1, i % 5 === 0 ? '#a8d5ff' : '#ffffff');
      }
      ctx.restore();
    },
  },
  {
    id: 'jungle',
    name: 'Emerald Jungle',
    swatch: 'radial-gradient(circle at 35% 35%, #55e89f66, #134a35 55%, #071a14)',
    accent: '#59eba0',
    tileWidth: 180,
    tileHeight: 180,
    fog: ['#3de6900e', '#0a33262e', '#020b08bf'],
    buildTile(ctx) {
      return createPatternTile(ctx, 180, 180, (g) => {
        g.fillStyle = '#071a14';
        g.fillRect(0, 0, 180, 180);
        g.strokeStyle = '#2dc47c2b';
        g.lineWidth = 1.2;
        for (const [cx, cy] of [
          [90, 90],
          [0, 0],
          [180, 0],
          [0, 180],
          [180, 180],
        ] as const) {
          g.beginPath();
          for (let s = 0; s < 6; s++) {
            const a = (s * Math.PI) / 3;
            const px = cx + Math.cos(a) * 52;
            const py = cy + Math.sin(a) * 52;
            if (s === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
          }
          g.closePath();
          g.stroke();

          g.fillStyle = '#38d9891e';
          for (let s = 0; s < 3; s++) {
            g.save();
            g.translate(cx, cy);
            g.rotate((s * tau) / 3 + 0.35);
            g.beginPath();
            g.ellipse(0, -24, 9, 20, 0, 0, tau);
            g.fill();
            g.restore();
          }
        }
      });
    },
    ambient(ctx, now, cx, cy, w, h, dot) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 65; i++) {
        const x = delta(i * 523 - cx + Math.sin(now / 1500 + i) * 28);
        const y = delta(i * 359 - cy + Math.cos(now / 1900 + i * 1.3) * 24);
        if (Math.abs(x) > w + 20 || Math.abs(y) > h + 20) continue;
        const glow = 0.28 + 0.4 * Math.abs(Math.sin(now / 700 + i * 1.9));
        ctx.globalAlpha = glow;
        dot(x, y, 5, i % 3 === 0 ? '#e4ff7a33' : '#50ffaa33');
        dot(x, y, 1.8, i % 3 === 0 ? '#eaff99' : '#8affc4');
      }
      ctx.restore();
    },
  },
  {
    id: 'retro',
    name: 'Synth Grid',
    swatch: 'linear-gradient(135deg, #2d0b4f, #120624 52%, #00c4d455)',
    accent: '#ff4fd8',
    tileWidth: 160,
    tileHeight: 160,
    fog: ['#ff2fb912', '#26084a2c', '#090212c2'],
    buildTile(ctx) {
      return createPatternTile(ctx, 160, 160, (g) => {
        g.fillStyle = '#120624';
        g.fillRect(0, 0, 160, 160);
        g.strokeStyle = '#ff38c838';
        g.lineWidth = 1;
        for (let i = 0; i <= 160; i += 40) {
          g.beginPath();
          g.moveTo(i, 0);
          g.lineTo(i, 160);
          g.stroke();
          g.beginPath();
          g.moveTo(0, i);
          g.lineTo(160, i);
          g.stroke();
        }
        g.strokeStyle = '#00f6ff40';
        g.lineWidth = 1.4;
        g.strokeRect(0, 0, 160, 160);
        for (let y = 0; y < 160; y += 80) {
          for (let x = 0; x < 160; x += 80) {
            g.fillStyle = '#00f6ff77';
            g.beginPath();
            g.arc(x, y, 2.2, 0, tau);
            g.fill();
          }
        }
      });
    },
    ambient(ctx, now, _cx, _cy, w, h, dot) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 2; i++) {
        const x = w * 0.65 * Math.sin(now / 8200 + i * Math.PI);
        const y = h * 0.55 * Math.cos(now / 7400 + i * 2.4);
        const r = Math.max(w, h) * 0.85;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
        glow.addColorStop(0, i === 0 ? '#ff2fb926' : '#00e5ff20');
        glow.addColorStop(1, '#00000000');
        dot(x, y, r, glow);
      }
      ctx.restore();
    },
  },
  {
    id: 'honeycomb',
    name: 'Honeycomb',
    swatch: 'radial-gradient(circle at 35% 35%, #ffbf3f77, #61400b 58%, #151007)',
    accent: '#ffc94d',
    tileWidth: 240,
    tileHeight: 144,
    fog: ['#ffbe3312', '#4a2f062c', '#0b0803c2'],
    buildTile(ctx) {
      return createPatternTile(ctx, 240, 144, (g) => {
        g.fillStyle = '#151007';
        g.fillRect(0, 0, 240, 144);
        g.strokeStyle = '#ffbe3340';
        g.lineWidth = 1.5;
        for (let col = -1; col <= 2; col++) {
          for (let row = -1; row <= 1; row++) {
            const x = col * 120;
            const y = row * 144 + Math.abs(col % 2) * 72;
            g.beginPath();
            g.moveTo(x - 80, y);
            g.lineTo(x - 40, y - 72);
            g.lineTo(x + 40, y - 72);
            g.lineTo(x + 80, y);
            g.lineTo(x + 40, y + 72);
            g.lineTo(x - 40, y + 72);
            g.closePath();
            g.stroke();
            g.fillStyle = '#ffb82e0b';
            g.fill();
          }
        }
      });
    },
    ambient(ctx, now, cx, cy, w, h, dot) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 60; i++) {
        const x = delta(i * 499 - cx + now * 0.008);
        const y = delta(i * 311 - cy + Math.sin(now / 1600 + i) * 18);
        if (Math.abs(x) > w + 16 || Math.abs(y) > h + 16) continue;
        ctx.globalAlpha = 0.25 + 0.28 * Math.sin(now / 650 + i * 1.4);
        dot(x, y, i % 4 === 0 ? 2.6 : 1.5, '#ffd466');
      }
      ctx.restore();
    },
  },
  {
    id: 'ocean',
    name: 'Ocean Depths',
    swatch: 'radial-gradient(circle at 35% 30%, #2dd9ff66, #0a4263 58%, #041322)',
    accent: '#42d9ff',
    tileWidth: 240,
    tileHeight: 240,
    fog: ['#00c8ff12', '#062c4a30', '#020812c4'],
    buildTile(ctx) {
      return createPatternTile(ctx, 240, 240, (g) => {
        g.fillStyle = '#041322';
        g.fillRect(0, 0, 240, 240);
        g.strokeStyle = '#38d8ff24';
        g.lineWidth = 1.4;
        for (const [x, y, r] of [
          [70, 74, 46],
          [178, 168, 52],
          [190, 48, 28],
          [48, 196, 32],
        ] as const) {
          g.beginPath();
          g.arc(x, y, r, 0, tau);
          g.stroke();
          g.strokeStyle = '#7beeff14';
          g.beginPath();
          g.arc(x, y, r * 0.62, 0.2, 2.3);
          g.stroke();
          g.strokeStyle = '#38d8ff24';
        }
      });
    },
    ambient(ctx, now, cx, cy, w, h, dot) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 48; i++) {
        const x = delta(i * 467 - cx + Math.sin(now / 1900 + i) * 14);
        const y = delta(i * 331 - cy - now * (0.012 + (i % 3) * 0.006));
        if (Math.abs(x) > w + 18 || Math.abs(y) > h + 18) continue;
        const r = 2 + (i % 4) * 1.4;
        ctx.globalAlpha = 0.22 + 0.16 * Math.sin(now / 800 + i);
        ctx.strokeStyle = '#7ef0ff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, tau);
        ctx.stroke();
        dot(x - r * 0.3, y - r * 0.3, r * 0.25, '#e8fbff');
      }
      ctx.restore();
    },
  },
  {
    id: 'slate',
    name: 'Minimal Slate',
    swatch: 'radial-gradient(circle at 35% 35%, #58658066, #242a38 58%, #11141c)',
    accent: '#98a6c4',
    tileWidth: 240,
    tileHeight: 144,
    fog: ['#ffffff04', '#0b0e1518', '#06080cb0'],
    buildTile(ctx) {
      return createPatternTile(ctx, 240, 144, (g) => {
        g.fillStyle = '#11141c';
        g.fillRect(0, 0, 240, 144);
        g.strokeStyle = '#9aa8c418';
        g.lineWidth = 1;
        for (let col = -1; col <= 2; col++) {
          for (let row = -1; row <= 1; row++) {
            const x = col * 120;
            const y = row * 144 + Math.abs(col % 2) * 72;
            g.beginPath();
            g.moveTo(x - 80, y);
            g.lineTo(x - 40, y - 72);
            g.lineTo(x + 40, y - 72);
            g.lineTo(x + 80, y);
            g.stroke();
          }
        }
      });
    },
    ambient() {
      // Intentionally clean with no floating dust.
    },
  },
];

export function getBackground(id: unknown): ArenaBackground {
  if (typeof id === 'string') {
    const match = BACKGROUNDS.find((bg) => bg.id === id);
    if (match) return match;
  }
  return BACKGROUNDS[0];
}
