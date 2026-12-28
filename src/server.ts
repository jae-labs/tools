import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from 'bun';
import service from '../service.ts';
import { createApp, type StaticAssetResult } from './server/app.ts';
import { TICK_MS } from './shared/snake.ts';
import { SnakeGame } from './server/games/snake.ts';
import { isAllowedSnakeOrigin } from './server/games/snake-origin.ts';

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
let snakeTimer: ReturnType<typeof setInterval> | null = null;
let snakeConnections = 0;
const MAX_SNAKE_CONNECTIONS = 128;
const app = createApp({
  serveStatic,
  getSnakeStatus: () => snake.status(MAX_SNAKE_CONNECTIONS),
});

type SnakeSocket = { id: string; joined: boolean; lastMessage: number };


const server = serve<SnakeSocket>({
  hostname: '0.0.0.0',
  port: service.port(),
  idleTimeout: 30,
  fetch(request, server) {
    if (new URL(request.url).pathname === '/ws/snake') {
      if (!isAllowedSnakeOrigin(request.headers.get('origin'), request.headers.get('host'))) {
        return new Response('Forbidden', { status: 403 });
      }
      if (snakeConnections >= MAX_SNAKE_CONNECTIONS) return new Response('Arena is full', { status: 503 });
      if (server.upgrade(request, { data: { id: crypto.randomUUID(), joined: false, lastMessage: 0 } })) return;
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
    open() { snakeConnections++; },
    message(socket, message) {
      if (typeof message !== 'string') return;
      const now = Date.now();
      if (now - socket.data.lastMessage < 40) return;
      socket.data.lastMessage = now;
      let input: { type?: string; name?: unknown; look?: unknown; angle?: unknown; boost?: unknown };
      try { input = JSON.parse(message); } catch { return; }
      if (!input || typeof input !== 'object') return;
      if (input.type === 'join' && !socket.data.joined && typeof input.name === 'string') {
        const name = input.name.trim().replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 20);
        if (!name || !snake.join(socket.data.id, name, false, input.look)) { socket.send(JSON.stringify({ type: 'error', message: 'Choose a name or try again when space is available.' })); return; }
        if (!snakeTimer) snake.addBots();
        socket.data.joined = true;
        socket.subscribe('snake');
        socket.send(JSON.stringify({ type: 'joined', id: socket.data.id }));
        server.publish('snake', JSON.stringify(snake.snapshot()));
        snakeTimer ??= setInterval(() => { snake.tick(); server.publish('snake', JSON.stringify(snake.broadcastFrame())); }, TICK_MS);
      } else if (input.type === 'turn') snake.turn(socket.data.id, input.angle, input.boost);
      else if (input.type === 'respawn') snake.respawn(socket.data.id);
    },
    close(socket) {
      snakeConnections--;
      snake.leave(socket.data.id);
      if (!snake.players.size && snakeTimer) { clearInterval(snakeTimer); snakeTimer = null; }
      else server.publish('snake', JSON.stringify(snake.snapshot()));
    },
  },
});
