export const MAX_SNAKE_CONNECTIONS = 128;
export const MAX_CONNECTIONS_PER_IP = 4;
export const MAX_UPGRADES_PER_IP_WINDOW = 10;
export const UPGRADE_WINDOW_MS = 60_000;
export const UNJOINED_TIMEOUT_MS = 5_000;
export const MAX_INVALID_MESSAGES = 5;
export const RESPAWN_COOLDOWN_MS = 1_500;
export const MIN_MESSAGE_INTERVAL_MS = 40;
export const DEAD_SOCKET_TIMEOUT_MS = 60_000;
export const AFK_SOCKET_TIMEOUT_MS = 180_000;

export type UpgradeCheckResult =
  | { ok: true }
  | { ok: false; status: 429 | 503; message: string };

const MAX_TRACKED_IPS = 1024;

export class SnakeGuard {
  private totalConnections = 0;
  private connectionsByIp = new Map<string, number>();
  private upgradesByIp = new Map<string, number[]>();

  constructor(private now: () => number = Date.now) {}

  private pruneExpiredUpgrades(now: number) {
    const cutoff = now - UPGRADE_WINDOW_MS;
    for (const [ip, timestamps] of this.upgradesByIp) {
      const recent = timestamps.filter((t) => t > cutoff);
      if (recent.length === 0) {
        this.upgradesByIp.delete(ip);
      } else if (recent.length !== timestamps.length) {
        this.upgradesByIp.set(ip, recent);
      }
    }
  }

  checkUpgrade(ip: string): UpgradeCheckResult {
    if (this.totalConnections >= MAX_SNAKE_CONNECTIONS) {
      return { ok: false, status: 503, message: 'Arena is full' };
    }

    if (ip && ip !== 'unknown') {
      const activeForIp = this.connectionsByIp.get(ip) ?? 0;
      if (activeForIp >= MAX_CONNECTIONS_PER_IP) {
        return { ok: false, status: 429, message: 'Too many connections from this network' };
      }

      const now = this.now();
      const cutoff = now - UPGRADE_WINDOW_MS;
      const recent = (this.upgradesByIp.get(ip) ?? []).filter((t) => t > cutoff);
      if (recent.length >= MAX_UPGRADES_PER_IP_WINDOW) {
        this.upgradesByIp.set(ip, recent);
        return { ok: false, status: 429, message: 'Too many connection attempts. Please wait a moment.' };
      }

      recent.push(now);
      this.upgradesByIp.set(ip, recent);
      if (this.upgradesByIp.size > MAX_TRACKED_IPS) {
        this.pruneExpiredUpgrades(now);
      }
    }

    return { ok: true };
  }

  reserveUpgrade(ip: string): UpgradeCheckResult {
    const result = this.checkUpgrade(ip);
    if (result.ok) this.onOpen(ip);
    return result;
  }

  onOpen(ip: string) {
    this.totalConnections++;
    if (ip && ip !== 'unknown') {
      this.connectionsByIp.set(ip, (this.connectionsByIp.get(ip) ?? 0) + 1);
    }
  }

  releaseConnection(ip: string) {
    this.totalConnections = Math.max(0, this.totalConnections - 1);
    if (ip && ip !== 'unknown') {
      const next = (this.connectionsByIp.get(ip) ?? 0) - 1;
      if (next <= 0) this.connectionsByIp.delete(ip);
      else this.connectionsByIp.set(ip, next);
    }
  }

  onClose(ip: string) {
    this.releaseConnection(ip);
  }

  canRespawn(lastRespawnAt: number): boolean {
    return this.now() - lastRespawnAt >= RESPAWN_COOLDOWN_MS;
  }

  isMessageAllowed(lastMessageAt: number): boolean {
    return this.now() - lastMessageAt >= MIN_MESSAGE_INTERVAL_MS;
  }

  isDeadTimedOut(diedAt: number | null): boolean {
    return diedAt !== null && this.now() - diedAt >= DEAD_SOCKET_TIMEOUT_MS;
  }

  isAfkTimedOut(lastActiveAt: number): boolean {
    return this.now() - lastActiveAt >= AFK_SOCKET_TIMEOUT_MS;
  }

  getActiveConnections(): number {
    return this.totalConnections;
  }

  getIpConnections(ip: string): number {
    return this.connectionsByIp.get(ip) ?? 0;
  }
}
