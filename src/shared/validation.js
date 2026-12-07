const clean = (v, max = 500) =>
  String(v ?? '')
    .replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ')
    .trim()
    .slice(0, max);

const num = (v) => {
  const n = Math.round(Number(v) * 100) / 100;
  return Number.isFinite(n) ? n : 0;
};

const date = (v) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return '';
  const parsed = new Date(v + 'T12:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === v ? v : '';
};

export { clean, num, date };
