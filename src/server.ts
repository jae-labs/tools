import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from 'bun';
import service from '../service.ts';
import { createApp, type StaticAssetResult } from './server/app.ts';
import { TICK_MS } from './shared/snake.ts';
import { SnakeGame } from './server/games/snake.ts';
import { isAllowedSnakeOrigin } from './server/games/snake-origin.ts';
import {
  SnakeGuard,
  MAX_SNAKE_CONNECTIONS,
  UNJOINED_TIMEOUT_MS,
  MAX_INVALID_MESSAGES,
} from './server/games/snake-guard.ts';
import { extractClientIp } from './server/ip.ts';

const CLIENT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'client');

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
};

async function serveStatic(pathname: string, method: string): Promise<StaticAssetResult | null> {
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  if (!relative || relative.includes('..') || relative.includes('\0')) {
    return null;
  }

  const resolved = path.resolve(CLIENT_DIR, relative);
  if (!resolved.startsWith(`${CLIENT_DIR}${path.sep}`)) {
    return null;
  }

  const file = Bun.file(resolved);
  if (!(await file.exists())) {
    return null;
  }

  const ext = path.extname(resolved).toLowerCase();
  const isImmutable = pathname.startsWith('/assets/');

  return {
    body: method === 'HEAD' ? null : file,
    contentType: MIME_TYPES[ext] ?? 'application/octet-stream',
    cacheControl: isImmutable ? 'public, max-age=31536000, immutable' : 'no-cache',
  };
}

process.on('uncaughtException', (error) => {
  console.error('uncaughtException', error);
});
process.on('unhandledRejection', (reason) => {
  console.error('unhandledRejection', reason);
});

const snake = new SnakeGame();
const snakeGuard = new SnakeGuard();
let snakeTimer: ReturnType<typeof setInterval> | null = null;
const app = createApp({
  serveStatic,
  getSnakeStatus: () => snake.status(MAX_SNAKE_CONNECTIONS),
});

type SnakeSocket = {
  id: string;
  ip: string;
  joined: boolean;
  lastMessage: number;
  lastRespawn: number;
  invalidMessages: number;
  joinTimer: ReturnType<typeof setTimeout> | null;
};


const server = serve<SnakeSocket>({
  hostname: '0.0.0.0',
  port: service.port(),
  idleTimeout: 30,
  fetch(request, server) {
    if (new URL(request.url).pathname === '/ws/snake') {
      if (!isAllowedSnakeOrigin(request.headers.get('origin'), request.headers.get('host'))) {
        return new Response('Forbidden', { status: 403 });
      }
      const clientIp = extractClientIp(request.headers, server.requestIP(request)).ip || 'unknown';
      const admission = snakeGuard.checkUpgrade(clientIp);
      if (!admission.ok) {
        return new Response(admission.message, { status: admission.status });
      }
      if (server.upgrade(request, {
        data: {
          id: crypto.randomUUID(),
          ip: clientIp,
          joined: false,
          lastMessage: 0,
          lastRespawn: 0,
          invalidMessages: 0,
          joinTimer: null,
        },
      })) return;
      return new Response('WebSocket required', { status: 400 });
    }
    const socketAddress = server.requestIP(request);
    return app.fetch(request, socketAddress);
  },
  websocket: {
    idleTimeout: 30,
    sendPings: true,
    maxPayloadLength: 1024,
    backpressureLimit: 524288,
    closeOnBackpressureLimit: true,
    open(socket) {
      snakeGuard.onOpen(socket.data.ip);
      socket.data.joinTimer = setTimeout(() => {
        if (!socket.data.joined) socket.close(1008, 'Join timeout');
      }, UNJOINED_TIMEOUT_MS);
    },
    message(socket, message) {
      const recordInvalid = () => {
        if (++socket.data.invalidMessages >= MAX_INVALID_MESSAGES) {
          socket.close(1008, 'Too many invalid messages');
        }
      };
      if (typeof message !== 'string') { recordInvalid(); return; }
      if (!snakeGuard.isMessageAllowed(socket.data.lastMessage)) return;
      socket.data.lastMessage = Date.now();
      let input: { type?: string; name?: unknown; look?: unknown; angle?: unknown; boost?: unknown };
      try { input = JSON.parse(message); } catch { recordInvalid(); return; }
      if (!input || typeof input !== 'object') { recordInvalid(); return; }
      if (input.type === 'join' && !socket.data.joined && typeof input.name === 'string') {
        const name = input.name.trim().replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 20);
        if (!name || !snake.join(socket.data.id, name, false, input.look)) {
          socket.send(JSON.stringify({ type: 'error', message: 'Choose a name or try again when space is available.' }));
          return;
        }
        if (socket.data.joinTimer) { clearTimeout(socket.data.joinTimer); socket.data.joinTimer = null; }
        socket.data.invalidMessages = 0;
        if (!snakeTimer) snake.addBots();
        socket.data.joined = true;
        socket.subscribe('snake');
        socket.send(JSON.stringify({ type: 'joined', id: socket.data.id }));
        server.publish('snake', JSON.stringify(snake.snapshot()));
        snakeTimer ??= setInterval(() => { snake.tick(); server.publish('snake', JSON.stringify(snake.broadcastFrame())); }, TICK_MS);
      } else if (input.type === 'turn') {
        if (!socket.data.joined) { recordInvalid(); return; }
        snake.turn(socket.data.id, input.angle, input.boost);
      } else if (input.type === 'respawn') {
        if (!socket.data.joined) { recordInvalid(); return; }
        if (!snakeGuard.canRespawn(socket.data.lastRespawn)) return;
        socket.data.lastRespawn = Date.now();
        snake.respawn(socket.data.id);
      } else {
        recordInvalid();
      }
    },
    close(socket) {
      if (socket.data.joinTimer) { clearTimeout(socket.data.joinTimer); socket.data.joinTimer = null; }
      snakeGuard.onClose(socket.data.ip);
      snake.leave(socket.data.id);
      if (!snake.players.size && snakeTimer) { clearInterval(snakeTimer); snakeTimer = null; }
      else server.publish('snake', JSON.stringify(snake.snapshot()));
    },
  },
});
