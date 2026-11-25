export const normalizeDate = (d) => {
  if (!d || typeof d !== 'string') return null;
  const trimmed = d.trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
};

export const normalizeTime = (t) => {
  if (!t || typeof t !== 'string') return null;
  const match = t.trim().match(/^(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return null;
  const hh = parseInt(match[1], 10);
  const mm = parseInt(match[2], 10);
  const ss = match[3] ? parseInt(match[3], 10) : 0;
  if (hh > 23 || mm > 59 || ss > 59) return null;
  return `${match[1]}:${match[2]}:${String(ss).padStart(2, '0')}`;
};

export const toMysqlUtc = (dateObj) => {
  return dateObj.toISOString().slice(0, 19).replace('T', ' ');
};

export const computeDueAndRemindUtc = ({ due_date, due_time, due_at_utc, remind_before_minutes }) => {
  let dueDateObj = null;
  if (due_at_utc) {
    const parsed = new Date(due_at_utc);
    if (!Number.isNaN(parsed.getTime())) {
      dueDateObj = parsed;
    }
  }
  if (!dueDateObj) {
    const parsed = new Date(`${due_date}T${due_time}Z`);
    if (Number.isNaN(parsed.getTime())) return null;
    dueDateObj = parsed;
  }

  const leadMinutes = Math.max(0, parseInt(remind_before_minutes, 10) || 0);
  const remindDateObj = new Date(dueDateObj.getTime() - leadMinutes * 60 * 1000);

  return {
    dueAtMysql: toMysqlUtc(dueDateObj),
    remindAtMysql: toMysqlUtc(remindDateObj),
    leadMinutes,
  };
};
