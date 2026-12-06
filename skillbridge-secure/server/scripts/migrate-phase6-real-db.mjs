/**
 * Phase 6 one-time real DB migration script - PREPARED, NOT EXECUTED.
 *
 * Safety: refuses test DBs, requires explicit confirmation and expected DB name.
 * Does NOT import server.js and does NOT start schedulers/app processes.
 * It only imports ensureSchema() and db helpers; no migration is run unless
 * explicitly invoked with required env guards after approval.
 */
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, query } from '../config/db.js';
import ensureSchema from '../config/initSchema.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const REQUIRED_CONFIRM = 'YES';
const ALLOWED_REAL_DB = 'skillbridge_secure';
const PRECOUNT_TABLES = ['users', 'projects', 'certificates', 'reminders', 'timetable_entries'];

const fail = (message) => {
  console.error(`[phase6-migration] BLOCKED: ${message}`);
  process.exit(1);
};

const assertGuards = () => {
  const confirm = process.env.CONFIRM_REAL_DB_MIGRATION;
  const expectedDb = process.env.EXPECTED_DB_NAME;
  const actualDb = process.env.DB_NAME;

  if (confirm !== REQUIRED_CONFIRM) {
    fail(`CONFIRM_REAL_DB_MIGRATION must be exactly "${REQUIRED_CONFIRM}".`);
  }
  if (!expectedDb) {
    fail('EXPECTED_DB_NAME is required.');
  }
  if (!actualDb) {
    fail('DB_NAME is required.');
  }
  if (expectedDb !== actualDb) {
    fail(`EXPECTED_DB_NAME (${expectedDb}) must match DB_NAME (${actualDb}).`);
  }
  if (/^skillbridge_test_/i.test(actualDb)) {
    fail(`Refusing test database name: ${actualDb}`);
  }
  if (actualDb !== ALLOWED_REAL_DB) {
    fail(`Refusing unexpected target database: ${actualDb}. Expected ${ALLOWED_REAL_DB}.`);
  }

  return { actualDb };
};

const getCounts = async () => {
  const counts = {};
  for (const table of PRECOUNT_TABLES) {
    const [rows] = await query(`SELECT COUNT(*) AS count FROM \`${table}\``);
    counts[table] = Number(rows.count);
  }
  return counts;
};

const getPhaseTestUsers = async () => {
  const [rows] = await query(
    "SELECT COUNT(*) AS count FROM users WHERE email LIKE 'phase%@example.test'"
  );
  return Number(rows.count);
};

const objectExists = async (sql, params) => {
  const [rows] = await query(sql, params);
  return rows.length > 0;
};

const verifyObjects = async () => {
  const db = process.env.DB_NAME;
  const profilePhotoPublic = await objectExists(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'profile_photo_public'`,
    [db]
  );
  const revokedTokens = await objectExists(
    `SELECT TABLE_NAME FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'revoked_tokens'`,
    [db]
  );
  const rateLimitHits = await objectExists(
    `SELECT TABLE_NAME FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'rate_limit_hits'`,
    [db]
  );
  return { profilePhotoPublic, revokedTokens, rateLimitHits };
};

const printRollback = () => {
  console.log('[phase6-migration] Rollback (after stopping app):');
  console.log('  1) Preferred: restore verified mysqldump backup.');
  console.log('  2) Surgical only if no dependent post-migration data must be preserved:');
  console.log('     DROP TABLE IF EXISTS rate_limit_hits;');
  console.log('     DROP TABLE IF EXISTS revoked_tokens;');
  console.log('     ALTER TABLE users DROP COLUMN profile_photo_public;');
  console.log('  3) Re-run read-only count/object verification before app startup.');
};

export const runPhase6Migration = async () => {
  const { actualDb } = assertGuards();
  console.log(`[phase6-migration] Guards passed for DB: ${actualDb}`);
  console.log('[phase6-migration] Pre-migration read-only checks...');
  const beforeCounts = await getCounts();
  const beforePhaseUsers = await getPhaseTestUsers();
  const beforeObjects = await verifyObjects();
  console.log({ beforeCounts, beforePhaseUsers, beforeObjects });

  console.log('[phase6-migration] Executing ensureSchema() only (no server/schedulers)...');
  await ensureSchema();

  console.log('[phase6-migration] Post-migration verification...');
  const afterCounts = await getCounts();
  const afterPhaseUsers = await getPhaseTestUsers();
  const afterObjects = await verifyObjects();
  console.log({ afterCounts, afterPhaseUsers, afterObjects });

  const countsMatch = PRECOUNT_TABLES.every((t) => beforeCounts[t] === afterCounts[t]);
  const phaseUsersUnchanged = beforePhaseUsers === afterPhaseUsers;
  const objectsPresent = afterObjects.profilePhotoPublic && afterObjects.revokedTokens && afterObjects.rateLimitHits;

  if (!countsMatch || !phaseUsersUnchanged || !objectsPresent) {
    printRollback();
    throw new Error('Post-migration verification failed. See rollback instructions above.');
  }

  console.log('[phase6-migration] Verification passed. No pre-existing table counts changed.');
  printRollback();
};

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  runPhase6Migration()
    .catch((err) => {
      console.error('[phase6-migration] FAILED:', err.message);
      printRollback();
      process.exitCode = 1;
    })
    .finally(async () => {
      try {
        await pool.end();
      } catch {
        // ignore pool close errors during failure reporting
      }
    });
}
