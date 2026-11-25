import { query, withTransaction } from '../config/db.js';

const CATEGORY_LABELS = {
  assignment: 'Assignment',
  exam: 'Exam',
  project_deadline: 'Project Deadline',
  interview: 'Interview',
  personal: 'Personal Task',
};

const formatTimeShort = (timeStr) => {
  if (!timeStr) return '';
  return String(timeStr).slice(0, 5);
};

const formatDateShort = (dateVal) => {
  if (!dateVal) return '';
  if (dateVal instanceof Date) {
    return dateVal.toISOString().slice(0, 10);
  }
  return String(dateVal).slice(0, 10);
};

let isRunning = false;

/**
 * Checks due pending reminders and writes persistent notifications to MySQL.
 * Uses an atomic UPDATE guard on notification_sent so duplicate alerts are prevented.
 */
export const processDueReminders = async (userId = null) => {
  if (isRunning && !userId) return 0;
  if (!userId) isRunning = true;

  let dispatched = 0;
  try {
    let sql = `
      SELECT id, user_id, title, description, category, priority, due_date, due_time
      FROM reminders
      WHERE status = 'pending'
        AND notification_sent = FALSE
        AND remind_at <= UTC_TIMESTAMP()
    `;
    const params = [];

    if (userId) {
      sql += ' AND user_id = ?';
      params.push(userId);
    }

    sql += ' ORDER BY remind_at ASC LIMIT 50';

    const [dueReminders] = await query(sql, params);

    for (const r of dueReminders) {
      const claimed = await withTransaction(async (connection) => {
        const [claimResult] = await connection.query(
          `UPDATE reminders
           SET notification_sent = TRUE, notified_at = UTC_TIMESTAMP()
           WHERE id = ? AND notification_sent = FALSE AND status = 'pending'`,
          [r.id]
        );

        if (claimResult.affectedRows !== 1) return false;

        const catLabel = CATEGORY_LABELS[r.category] || 'Reminder';
        const priorityTag = String(r.priority || 'medium').toUpperCase();
        const dueStr = `${formatDateShort(r.due_date)} ${formatTimeShort(r.due_time)}`.trim();
        const descPart = r.description ? ` — ${r.description.slice(0, 140)}` : '';

        const title = `[${priorityTag}] ${catLabel}: ${r.title}`;
        const message = `Due ${dueStr}${descPart}`;

        await connection.query(
          'INSERT INTO notifications (user_id, title, message, link) VALUES (?, ?, ?, ?)',
          [r.user_id, title.slice(0, 200), message, '/reminders']
        );

        return true;
      });

      if (claimed) dispatched += 1;
    }
  } catch (err) {
    console.error('Reminder scheduler error:', err.message);
  } finally {
    if (!userId) isRunning = false;
  }

  return dispatched;
};

let schedulerHandle = null;

export const startReminderScheduler = (intervalMs = 30000) => {
  if (schedulerHandle) return schedulerHandle;
  processDueReminders();
  schedulerHandle = setInterval(() => {
    processDueReminders();
  }, intervalMs);
  return schedulerHandle;
};

export default { processDueReminders, startReminderScheduler };
