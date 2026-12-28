import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, SQL, type ServerWebSocket } from 'bun';
import service from '../service.ts';
import { createApp, type StaticAssetResult } from './server/app.ts';
import { TICK_MS } from './shared/snake.ts';
import { validateSnakeName } from './shared/snake-name.ts';
import { SnakeGame } from './server/games/snake.ts';
import { isAllowedSnakeOrigin } from './server/games/snake-origin.ts';
import {
  SnakeGuard,
  MAX_SNAKE_CONNECTIONS,
  UNJOINED_TIMEOUT_MS,
  MAX_INVALID_MESSAGES,
} from './server/games/snake-guard.ts';
import {
  createPgSnakeScoreStore,
  MemorySnakeScoreStore,
  MIN_PERSIST_SCORE,
  type SnakeScoreStore,
  type SqlExecutor,
} from './server/games/snake-scores.ts';
import { SnakeMetrics } from './server/games/snake-metrics.ts';
import { extractTrustedClientIp } from './server/ip.ts';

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

let scoreStore: SnakeScoreStore = new MemorySnakeScoreStore();
try {
  const { db } = service.load();
  if (db?.url) {
    const sql = new SQL({ url: db.url, max: 1, idleTimeout: 10, prepare: false });
    const exec: SqlExecutor = async (strings, ...values) => {
      const rows = await sql(strings, ...values);
      return rows as Record<string, unknown>[];
    };
    scoreStore = createPgSnakeScoreStore(exec);
  }
} catch (error) {
  console.warn('Snakey Postgres binding unavailable; using in-memory leaderboard fallback.', error);
}

const snake = new SnakeGame();
const snakeGuard = new SnakeGuard();
const snakeMetrics = new SnakeMetrics();
let snakeTimer: ReturnType<typeof setInterval> | null = null;
let tickCount = 0;
const app = createApp({
  serveStatic,
  getSnakeStatus: () => ({
    ...snake.status(MAX_SNAKE_CONNECTIONS),
    health: { ...snakeMetrics.snapshot() },
  }),
  getSnakeLeaderboard: async (limit) => {
    try {
      return await scoreStore.getTopScores(limit);
    } catch (error) {
      snakeMetrics.recordDbReadFailed();
      throw error;
    }
  },
});

type SnakeSocket = {
  id: string;
  ip: string;
  joined: boolean;
  lastMessage: number;
  lastRespawn: number;
  lastActiveAt: number;
  lastAngle: number | null;
  lastBoost: boolean | null;
  diedAt: number | null;
  invalidMessages: number;
  runPersisted: boolean;
  joinTimer: ReturnType<typeof setTimeout> | null;
};

const activeSockets = new Map<string, ServerWebSocket<SnakeSocket>>();

function persistOnlineScore(name: string, score: number, length: number) {
  if (score < MIN_PERSIST_SCORE) return;
  void scoreStore
    .recordRun({ name, score, length, bot: false })
    .then(() => {
      snakeMetrics.recordDbWriteOk();
    })
    .catch((error) => {
      snakeMetrics.recordDbWriteFailed();
      console.error('Failed to persist Snakey score', error);
    });
}

const server = serve<SnakeSocket>({
  hostname: '0.0.0.0',
  port: service.port(),
  idleTimeout: 30,
  fetch(request, server) {
    if (new URL(request.url).pathname === '/ws/snake') {
      if (!isAllowedSnakeOrigin(request.headers.get('origin'), request.headers.get('host'))) {
        snakeMetrics.recordWsRejectedOrigin();
        return new Response('Forbidden', { status: 403 });
      }
      const clientIp = extractTrustedClientIp(request.headers, server.requestIP(request));
      const admission = snakeGuard.reserveUpgrade(clientIp);
      if (!admission.ok) {
        if (admission.status === 503) snakeMetrics.recordWsRejectedCapacity();
        else snakeMetrics.recordWsRejectedRateLimit();
        return new Response(admission.message, { status: admission.status });
      }
      if (server.upgrade(request, {
        data: {
          id: crypto.randomUUID(),
          ip: clientIp,
          joined: false,
          lastMessage: 0,
          lastRespawn: 0,
          lastActiveAt: 0,
          lastAngle: null,
          lastBoost: null,
          diedAt: null,
          invalidMessages: 0,
          runPersisted: false,
          joinTimer: null,
        },
      })) return;
      snakeGuard.releaseConnection(clientIp);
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
      if (input.type === 'join' && !socket.data.joined) {
        const validated = validateSnakeName(input.name);
        if (!validated.ok) {
          socket.send(JSON.stringify({ type: 'error', message: validated.message }));
          return;
        }
        if (!snake.join(socket.data.id, validated.name, false, input.look)) {
          socket.send(JSON.stringify({ type: 'error', message: 'Arena is full right now. Try again shortly.' }));
          return;
        }
        if (socket.data.joinTimer) { clearTimeout(socket.data.joinTimer); socket.data.joinTimer = null; }
        socket.data.invalidMessages = 0;
        socket.data.lastActiveAt = Date.now();
        socket.data.diedAt = null;
        socket.data.lastAngle = null;
        socket.data.lastBoost = null;
        socket.data.runPersisted = false;
        activeSockets.set(socket.data.id, socket);
        if (!snakeTimer) snake.addBots();
        socket.data.joined = true;
        socket.subscribe('snake');
        socket.send(JSON.stringify({ type: 'joined', id: socket.data.id }));
        server.publish('snake', JSON.stringify(snake.snapshot()));
        snakeTimer ??= setInterval(() => {
          const tickStart = performance.now();
          const aliveHumansBefore = new Set<string>();
          for (const [id, player] of snake.players) {
            if (!player.bot && player.alive) aliveHumansBefore.add(id);
          }
          snake.tick();
          const now = Date.now();
          for (const id of aliveHumansBefore) {
            const player = snake.players.get(id);
            if (!player || player.alive) continue;
            const ws = activeSockets.get(id);
            if (ws) ws.data.diedAt = now;
            if ((!ws || !ws.data.runPersisted) && player.score >= MIN_PERSIST_SCORE) {
              if (ws) ws.data.runPersisted = true;
              persistOnlineScore(player.name, player.score, player.length);
            }
          }
          server.publish('snake', JSON.stringify(snake.broadcastFrame()));
          const tickMs = performance.now() - tickStart;
          if (snakeMetrics.recordTick(tickMs)) {
            console.warn(`[snakey] slow tick: ${tickMs.toFixed(1)}ms (players=${snake.players.size})`);
          }
          if (++tickCount >= 20) {
            tickCount = 0;
            for (const [id, ws] of activeSockets) {
              if (snakeGuard.isDeadTimedOut(ws.data.diedAt)) {
                snakeMetrics.recordWsTimeoutDead();
                ws.close(1000, 'Session timed out after game over');
              } else if (snake.players.get(id)?.alive && snakeGuard.isAfkTimedOut(ws.data.lastActiveAt)) {
                snakeMetrics.recordWsTimeoutAfk();
                ws.close(1000, 'Session timed out due to inactivity');
              }
            }
          }
        }, TICK_MS);
      } else if (input.type === 'turn') {
        if (!socket.data.joined) { recordInvalid(); return; }
        if (typeof input.angle === 'number' && Number.isFinite(input.angle) && typeof input.boost === 'boolean') {
          if (
            socket.data.lastAngle === null
            || Math.abs(input.angle - socket.data.lastAngle) > 1e-4
            || input.boost !== socket.data.lastBoost
          ) {
            socket.data.lastActiveAt = Date.now();
            socket.data.lastAngle = input.angle;
            socket.data.lastBoost = input.boost;
          }
        }
        snake.turn(socket.data.id, input.angle, input.boost);
      } else if (input.type === 'respawn') {
        if (!socket.data.joined) { recordInvalid(); return; }
        if (snake.players.get(socket.data.id)?.alive) return;
        if (!snakeGuard.canRespawn(socket.data.lastRespawn)) return;
        const now = Date.now();
        socket.data.lastRespawn = now;
        if (!snake.respawn(socket.data.id)) {
          socket.send(JSON.stringify({ type: 'error', message: 'Arena is full right now. Try again shortly.' }));
          return;
        }
        socket.data.diedAt = null;
        socket.data.lastActiveAt = now;
        socket.data.runPersisted = false;
      } else if (input.type === 'leave') {
        if (!socket.data.joined) { recordInvalid(); return; }
        const leaving = snake.players.get(socket.data.id);
        if (leaving && !leaving.bot && !socket.data.runPersisted && leaving.score >= MIN_PERSIST_SCORE) {
          socket.data.runPersisted = true;
          persistOnlineScore(leaving.name, leaving.score, leaving.length);
        }
      } else {
        recordInvalid();
      }
    },
    close(socket) {
      if (socket.data.joinTimer) { clearTimeout(socket.data.joinTimer); socket.data.joinTimer = null; }
      activeSockets.delete(socket.data.id);
      const leaving = snake.players.get(socket.data.id);
      if (leaving && !leaving.bot && !socket.data.runPersisted && leaving.score >= MIN_PERSIST_SCORE) {
        socket.data.runPersisted = true;
        persistOnlineScore(leaving.name, leaving.score, leaving.length);
      }
      snakeGuard.releaseConnection(socket.data.ip);
      snake.leave(socket.data.id);
      if (!snake.players.size && snakeTimer) {
        clearInterval(snakeTimer);
        snakeTimer = null;
        tickCount = 0;
      } else if (snake.players.size > 0) {
        server.publish('snake', JSON.stringify(snake.snapshot()));
      }
    },
  },
});
