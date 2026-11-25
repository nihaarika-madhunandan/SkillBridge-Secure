import { query } from '../config/db.js';
import { cleanupExpiredRateLimitHits } from '../config/rateLimitStore.js';

let isRunning = false;

export const runCleanup = async () => {
  if (isRunning) return null;
  isRunning = true;

  try {
    const [revokedResult] = await query(
      'DELETE FROM revoked_tokens WHERE expires_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 5 MINUTE)'
    );
    const rateLimitDeleted = await cleanupExpiredRateLimitHits();
    return {
      revokedTokensDeleted: revokedResult.affectedRows || 0,
      rateLimitHitsDeleted: rateLimitDeleted,
    };
  } catch (err) {
    console.error('Cleanup scheduler error:', err.message);
    return null;
  } finally {
    isRunning = false;
  }
};

let schedulerHandle = null;

export const startCleanupScheduler = (intervalMs = 60 * 60 * 1000) => {
  if (schedulerHandle) return schedulerHandle;
  runCleanup();
  schedulerHandle = setInterval(() => {
    runCleanup();
  }, intervalMs);
  return schedulerHandle;
};

export default { runCleanup, startCleanupScheduler };
