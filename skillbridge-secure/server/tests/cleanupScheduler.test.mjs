import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();
if (process.env.TEST_DB_NAME) process.env.DB_NAME = process.env.TEST_DB_NAME;

const { pool } = await import('../config/db.js');
const { runCleanup } = await import('../services/cleanupScheduler.js');

const dbConfig = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT || 3306,
  database: process.env.DB_NAME,
};

describe('cleanup scheduler', { skip: !process.env.TEST_DB_NAME }, () => {
  test('removes expired revoked tokens and stale rate-limit hits', async () => {
    let connection = null;
    try {
      connection = await mysql.createConnection(dbConfig);
      const [[user]] = await connection.query('SELECT id FROM users ORDER BY id LIMIT 1');
      assert.ok(user, 'isolated test database needs at least one user');

      const oldJti = randomUUID();
      const recentJti = randomUUID();
      await connection.query(
        `INSERT INTO revoked_tokens (jti, user_id, expires_at)
         VALUES (?, ?, DATE_SUB(UTC_TIMESTAMP(), INTERVAL 10 MINUTE))`,
        [oldJti, user.id]
      );
      await connection.query(
        `INSERT INTO revoked_tokens (jti, user_id, expires_at)
         VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 10 MINUTE))`,
        [recentJti, user.id]
      );

      const oldHash = randomBytes(32).toString('hex');
      const recentHash = randomBytes(32).toString('hex');
      await connection.query(
        `INSERT INTO rate_limit_hits (key_hash, scope, hits, reset_at)
         VALUES (?, 'cleanup', 1, DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 MINUTE))`,
        [oldHash]
      );
      await connection.query(
        `INSERT INTO rate_limit_hits (key_hash, scope, hits, reset_at)
         VALUES (?, 'cleanup', 1, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 1 MINUTE))`,
        [recentHash]
      );

      const result = await runCleanup();

      assert.ok(result.revokedTokensDeleted >= 1);
      assert.ok(result.rateLimitHitsDeleted >= 1);

      const [[remainingRevoked]] = await connection.query(
        'SELECT COUNT(*) AS total FROM revoked_tokens WHERE jti IN (?, ?)',
        [oldJti, recentJti]
      );
      const [[remainingHits]] = await connection.query(
        'SELECT COUNT(*) AS total FROM rate_limit_hits WHERE key_hash IN (?, ?)',
        [oldHash, recentHash]
      );

      assert.equal(remainingRevoked.total, 1);
      assert.equal(remainingHits.total, 1);
    } finally {
      if (connection) await connection.end();
      await pool.end();
    }
  });
});
