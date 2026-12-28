import { validateSnakeName } from '../../shared/snake-name.ts';

export interface SnakeLeaderboardEntry {
  name: string;
  score: number;
  length: number;
  gamesPlayed: number;
  updatedAt: string;
}

export interface SnakeRunRecord {
  name: string;
  score: number;
  length: number;
  bot?: boolean;
}

export interface SnakeScoreStore {
  recordRun(run: SnakeRunRecord): Promise<void>;
  getTopScores(limit?: number): Promise<SnakeLeaderboardEntry[]>;
}

export type SqlExecutor = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => Promise<Record<string, unknown>[]>;

const FETCH_LIMIT = 25;
export const MIN_PERSIST_SCORE = 5;
export const MAX_PERSISTED_ROWS = 500;
const DEFAULT_PRUNE_EVERY_WRITES = 10;
const DEFAULT_CACHE_TTL_MS = 2_000;
const MAX_RETRY_ATTEMPTS = 5;
const DEFAULT_RETRY_DELAY_MS = 250;

const TRANSIENT_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'EPIPE',
  'ENOTFOUND',
  'EAI_AGAIN',
]);

const TRANSIENT_MESSAGE_FRAGMENTS = [
  'upstream database',
  'connection terminated',
  'connection refused',
  'terminating connection',
  'server closed the connection',
  'connection timeout',
  'timeout expired',
];

function isTransientPgError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const code = 'code' in error && typeof error.code === 'string' ? error.code : undefined;
  if (code !== undefined && TRANSIENT_CODES.has(code)) return true;
  const message = 'message' in error && typeof error.message === 'string' ? error.message.toLowerCase() : '';
  return TRANSIENT_MESSAGE_FRAGMENTS.some((fragment) => message.includes(fragment));
}

async function withRetry<T>(
  operation: () => Promise<T>,
  delayMs: number,
  sleep: (ms: number) => Promise<void>,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_RETRY_ATTEMPTS; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (!isTransientPgError(error) || attempt >= MAX_RETRY_ATTEMPTS) throw error;
      lastError = error;
      if (delayMs > 0) await sleep(delayMs * attempt);
    }
  }
  throw lastError;
}

function clampLimit(limit: number | undefined): number {
  const n = typeof limit === 'number' && Number.isFinite(limit) ? Math.floor(limit) : 10;
  return Math.max(1, Math.min(FETCH_LIMIT, n));
}

function sanitizeRun(run: SnakeRunRecord): { nameKey: string; name: string; score: number; length: number } | null {
  if (run.bot) return null;
  if (!Number.isFinite(run.score)) return null;
  const score = Math.floor(run.score);
  if (score < MIN_PERSIST_SCORE) return null;
  const validated = validateSnakeName(run.name);
  if (!validated.ok) return null;
  const rawLength = Number.isFinite(run.length) ? Math.floor(run.length) : 18;
  const length = Math.max(10, rawLength);
  return {
    nameKey: validated.name.toLowerCase(),
    name: validated.name,
    score,
    length,
  };
}

function normalizeTimestamp(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string' && value.trim()) return value;
  return new Date().toISOString();
}

function sortEntries(entries: SnakeLeaderboardEntry[]): SnakeLeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.updatedAt.localeCompare(b.updatedAt);
  });
}

export function createPgSnakeScoreStore(
  sql: SqlExecutor,
  opts: {
    now?: () => number;
    cacheTtlMs?: number;
    retryDelayMs?: number;
    maxRows?: number;
    pruneEveryWrites?: number;
    sleep?: (ms: number) => Promise<void>;
  } = {},
): SnakeScoreStore {
  const now = opts.now ?? Date.now;
  const cacheTtlMs = opts.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
  const retryDelayMs = opts.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;
  const maxRows = Math.max(1, Math.floor(opts.maxRows ?? MAX_PERSISTED_ROWS));
  const pruneEveryWrites = Math.max(1, Math.floor(opts.pruneEveryWrites ?? DEFAULT_PRUNE_EVERY_WRITES));
  const sleep = opts.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));

  let initPromise: Promise<void> | null = null;
  let cache: { entries: SnakeLeaderboardEntry[]; expiresAt: number } | null = null;
  let inflightRead: Promise<SnakeLeaderboardEntry[]> | null = null;
  let writesSincePrune = 0;

  async function ensureSchema(): Promise<void> {
    if (!initPromise) {
      initPromise = withRetry(
        async () => {
          await sql`
            create table if not exists snake_scores (
              name_key text primary key,
              name text not null,
              best_score integer not null check (best_score > 0),
              best_length integer not null check (best_length >= 10),
              games_played integer not null default 1 check (games_played >= 1),
              updated_at timestamptz not null default now()
            )
          `;
          await sql`
            create index if not exists snake_scores_leaderboard_idx
            on snake_scores (best_score desc, updated_at asc)
          `;
        },
        retryDelayMs,
        sleep,
      ).catch((error) => {
        initPromise = null;
        throw error;
      });
    }
    await initPromise;
  }

  return {
    async recordRun(run: SnakeRunRecord): Promise<void> {
      const sanitized = sanitizeRun(run);
      if (!sanitized) return;
      await ensureSchema();
      await withRetry(
        () => sql`
          insert into snake_scores (name_key, name, best_score, best_length, games_played, updated_at)
          values (${sanitized.nameKey}, ${sanitized.name}, ${sanitized.score}, ${sanitized.length}, 1, now())
          on conflict (name_key) do update set
            name = case when excluded.best_score >= snake_scores.best_score then excluded.name else snake_scores.name end,
            best_score = greatest(snake_scores.best_score, excluded.best_score),
            best_length = case when excluded.best_score >= snake_scores.best_score then excluded.best_length else snake_scores.best_length end,
            games_played = snake_scores.games_played + 1,
            updated_at = case when excluded.best_score > snake_scores.best_score then now() else snake_scores.updated_at end
        `,
        retryDelayMs,
        sleep,
      );
      if (++writesSincePrune >= pruneEveryWrites) {
        writesSincePrune = 0;
        await withRetry(
          () => sql`
            delete from snake_scores
            where name_key in (
              select name_key from snake_scores
              order by best_score desc, updated_at asc
              offset ${maxRows}
            )
          `,
          retryDelayMs,
          sleep,
        );
      }
      cache = null;
    },

    async getTopScores(limit = 10): Promise<SnakeLeaderboardEntry[]> {
      const safeLimit = clampLimit(limit);
      const ts = now();
      if (cache && ts < cache.expiresAt) {
        return cache.entries.slice(0, safeLimit);
      }
      if (!inflightRead) {
        inflightRead = (async () => {
          await ensureSchema();
          const rows = await withRetry(
            () => sql`
              select name, best_score, best_length, games_played, updated_at
              from snake_scores
              order by best_score desc, updated_at asc
              limit ${FETCH_LIMIT}
            `,
            retryDelayMs,
            sleep,
          );
          const entries: SnakeLeaderboardEntry[] = rows.map((row) => ({
            name: String(row.name ?? ''),
            score: Number(row.best_score ?? 0),
            length: Number(row.best_length ?? 18),
            gamesPlayed: Number(row.games_played ?? 1),
            updatedAt: normalizeTimestamp(row.updated_at),
          }));
          cache = { entries, expiresAt: now() + cacheTtlMs };
          return entries;
        })().finally(() => {
          inflightRead = null;
        });
      }
      const entries = await inflightRead;
      return entries.slice(0, safeLimit);
    },
  };
}

export class MemorySnakeScoreStore implements SnakeScoreStore {
  private rows = new Map<string, SnakeLeaderboardEntry>();
  private readonly maxRows: number;

  constructor(private now: () => number = Date.now, maxRows = MAX_PERSISTED_ROWS) {
    this.maxRows = Math.max(1, Math.floor(maxRows));
  }

  async recordRun(run: SnakeRunRecord): Promise<void> {
    const sanitized = sanitizeRun(run);
    if (!sanitized) return;
    const existing = this.rows.get(sanitized.nameKey);
    const iso = new Date(this.now()).toISOString();
    if (!existing) {
      this.rows.set(sanitized.nameKey, {
        name: sanitized.name,
        score: sanitized.score,
        length: sanitized.length,
        gamesPlayed: 1,
        updatedAt: iso,
      });
    } else {
      const beatsBest = sanitized.score > existing.score;
      const tiesBest = sanitized.score === existing.score;
      this.rows.set(sanitized.nameKey, {
        name: beatsBest || tiesBest ? sanitized.name : existing.name,
        score: Math.max(existing.score, sanitized.score),
        length: beatsBest || tiesBest ? sanitized.length : existing.length,
        gamesPlayed: existing.gamesPlayed + 1,
        updatedAt: beatsBest ? iso : existing.updatedAt,
      });
    }
    if (this.rows.size > this.maxRows) {
      const kept = sortEntries([...this.rows.values()]).slice(0, this.maxRows);
      this.rows = new Map(kept.map((entry) => [entry.name.toLowerCase(), entry]));
    }
  }

  async getTopScores(limit = 10): Promise<SnakeLeaderboardEntry[]> {
    return sortEntries([...this.rows.values()]).slice(0, clampLimit(limit));
  }
}
