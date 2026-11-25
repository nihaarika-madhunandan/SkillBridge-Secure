import { query } from './db.js';

/**
 * Ensures Phase 2 timetable and reminder tables exist for existing databases.
 */
export const ensureSchema = async () => {
  const [photoVisibilityColumn] = await query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'profile_photo_public'`
  );
  if (!photoVisibilityColumn) {
    await query('ALTER TABLE users ADD COLUMN profile_photo_public TINYINT(1) NOT NULL DEFAULT 0 AFTER profile_photo');
  }

  await query(`
    CREATE TABLE IF NOT EXISTS timetable_entries (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      title VARCHAR(200) NOT NULL,
      category ENUM('class', 'study', 'lab', 'project', 'internship', 'exam', 'personal', 'other') DEFAULT 'study',
      description TEXT,
      day_of_week ENUM('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday') NOT NULL,
      start_time TIME NOT NULL,
      end_time TIME NOT NULL,
      location VARCHAR(200),
      color VARCHAR(20) DEFAULT '#6366f1',
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_timetable_user (user_id),
      INDEX idx_timetable_day_time (user_id, day_of_week, start_time)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS reminders (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      title VARCHAR(200) NOT NULL,
      description TEXT,
      category ENUM('assignment', 'exam', 'project_deadline', 'interview', 'personal') DEFAULT 'assignment',
      priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
      due_date DATE NOT NULL,
      due_time TIME NOT NULL,
      due_at DATETIME NOT NULL,
      remind_before_minutes INT NOT NULL DEFAULT 0,
      remind_at DATETIME NOT NULL,
      status ENUM('pending', 'completed', 'dismissed') DEFAULT 'pending',
      notification_sent BOOLEAN DEFAULT FALSE,
      notified_at DATETIME NULL,
      completed_at DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_reminders_user (user_id),
      INDEX idx_reminders_due (user_id, status, due_at),
      INDEX idx_reminders_dispatch (status, notification_sent, remind_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS revoked_tokens (
      id INT AUTO_INCREMENT PRIMARY KEY,
      jti VARCHAR(36) NOT NULL UNIQUE,
      user_id INT NOT NULL,
      expires_at DATETIME NOT NULL,
      revoked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_expires_at (expires_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS rate_limit_hits (
      id INT AUTO_INCREMENT PRIMARY KEY,
      key_hash CHAR(64) NOT NULL,
      scope VARCHAR(32) NOT NULL,
      hits INT NOT NULL DEFAULT 1,
      reset_at DATETIME NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_rate_limit_key (key_hash, scope),
      INDEX idx_rate_limit_reset (reset_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
};

export default ensureSchema;
