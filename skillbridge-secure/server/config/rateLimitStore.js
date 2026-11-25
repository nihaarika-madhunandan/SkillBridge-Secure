import { createHmac } from 'crypto';
import { getOne, query } from './db.js';

const secret = process.env.RATE_LIMIT_KEY_SECRET || process.env.JWT_SECRET || 'development-rate-limit-secret';

const hashKey = (key) => createHmac('sha256', secret).update(String(key)).digest('hex');

export class MySqlRateLimitStore {
  constructor(scope) {
    this.scope = scope;
    this.prefix = `${scope}:`;
    this.windowMs = 15 * 60 * 1000;
  }

  init(options) {
    if (options?.windowMs) this.windowMs = options.windowMs;
  }

  async increment(key) {
    const keyHash = hashKey(key);
    const windowSeconds = Math.max(1, Math.ceil(this.windowMs / 1000));

    await query(
      `INSERT INTO rate_limit_hits (key_hash, scope, hits, reset_at)
       VALUES (?, ?, 1, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND))
       ON DUPLICATE KEY UPDATE
         hits = IF(reset_at <= UTC_TIMESTAMP(), 1, hits + 1),
         reset_at = IF(reset_at <= UTC_TIMESTAMP(), VALUES(reset_at), reset_at),
         updated_at = UTC_TIMESTAMP()`,
      [keyHash, this.scope, windowSeconds]
    );

    const row = await getOne(
      'SELECT hits, reset_at FROM rate_limit_hits WHERE key_hash = ? AND scope = ?',
      [keyHash, this.scope]
    );

    return { totalHits: Number(row?.hits || 1), resetTime: new Date(row?.reset_at || Date.now() + this.windowMs) };
  }

  async decrement(key) {
    await query(
      'UPDATE rate_limit_hits SET hits = GREATEST(hits - 1, 0) WHERE key_hash = ? AND scope = ?',
      [hashKey(key), this.scope]
    );
  }

  async resetKey(key) {
    await query('DELETE FROM rate_limit_hits WHERE key_hash = ? AND scope = ?', [hashKey(key), this.scope]);
  }

  async resetAll() {
    await query('DELETE FROM rate_limit_hits WHERE scope = ?', [this.scope]);
  }
}

export const cleanupExpiredRateLimitHits = async () => {
  const [result] = await query('DELETE FROM rate_limit_hits WHERE reset_at < UTC_TIMESTAMP()');
  return result.affectedRows || 0;
};
