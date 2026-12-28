export interface SnakeMetricsSnapshot {
  ticksTotal: number;
  avgTickMs: number;
  maxTickMs: number;
  slowTicks: number;
  wsRejectedOrigin: number;
  wsRejectedRateLimit: number;
  wsRejectedCapacity: number;
  wsTimeoutDead: number;
  wsTimeoutAfk: number;
  dbWritesOk: number;
  dbWritesFailed: number;
  dbReadsFailed: number;
}

const SLOW_TICK_MS = 25;
const WARN_TICK_MS = 40;
const WARN_COOLDOWN_MS = 10_000;

export class SnakeMetrics {
  private ticksTotal = 0;
  private avgTickMs = 0;
  private maxTickMs = 0;
  private slowTicks = 0;
  private lastSlowLogAt = -WARN_COOLDOWN_MS;
  private wsRejectedOrigin = 0;
  private wsRejectedRateLimit = 0;
  private wsRejectedCapacity = 0;
  private wsTimeoutDead = 0;
  private wsTimeoutAfk = 0;
  private dbWritesOk = 0;
  private dbWritesFailed = 0;
  private dbReadsFailed = 0;

  constructor(private now: () => number = Date.now) {}

  recordTick(durationMs: number): boolean {
    const clamped = Number.isFinite(durationMs) && durationMs >= 0 ? durationMs : 0;
    this.ticksTotal++;
    this.avgTickMs = this.ticksTotal === 1 ? clamped : this.avgTickMs * 0.9 + clamped * 0.1;
    if (clamped > this.maxTickMs) this.maxTickMs = clamped;
    if (clamped > SLOW_TICK_MS) this.slowTicks++;
    if (clamped > WARN_TICK_MS) {
      const ts = this.now();
      if (ts - this.lastSlowLogAt >= WARN_COOLDOWN_MS) {
        this.lastSlowLogAt = ts;
        return true;
      }
    }
    return false;
  }

  recordWsRejectedOrigin() { this.wsRejectedOrigin++; }
  recordWsRejectedRateLimit() { this.wsRejectedRateLimit++; }
  recordWsRejectedCapacity() { this.wsRejectedCapacity++; }
  recordWsTimeoutDead() { this.wsTimeoutDead++; }
  recordWsTimeoutAfk() { this.wsTimeoutAfk++; }
  recordDbWriteOk() { this.dbWritesOk++; }
  recordDbWriteFailed() { this.dbWritesFailed++; }
  recordDbReadFailed() { this.dbReadsFailed++; }

  snapshot(): SnakeMetricsSnapshot {
    return {
      ticksTotal: this.ticksTotal,
      avgTickMs: Math.round(this.avgTickMs * 100) / 100,
      maxTickMs: Math.round(this.maxTickMs * 100) / 100,
      slowTicks: this.slowTicks,
      wsRejectedOrigin: this.wsRejectedOrigin,
      wsRejectedRateLimit: this.wsRejectedRateLimit,
      wsRejectedCapacity: this.wsRejectedCapacity,
      wsTimeoutDead: this.wsTimeoutDead,
      wsTimeoutAfk: this.wsTimeoutAfk,
      dbWritesOk: this.dbWritesOk,
      dbWritesFailed: this.dbWritesFailed,
      dbReadsFailed: this.dbReadsFailed,
    };
  }
}
