export const getDefaultDate = () => new Date().toISOString().slice(0, 10);

export const parseDueTimestamp = (item) => {
  if (item.due_at) {
    const raw = String(item.due_at);
    const iso = raw.includes('T') ? raw : raw.replace(' ', 'T') + 'Z';
    const parsed = new Date(iso);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  const dateStr = String(item.due_date || '').slice(0, 10);
  const timeStr = String(item.due_time || '00:00').slice(0, 5);
  return new Date(`${dateStr}T${timeStr}:00`);
};
