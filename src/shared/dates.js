function addDays(d, n) {
  const x = new Date(`${d}T12:00:00Z`);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}

function addMonths(d, n) {
  const x = new Date(`${d}T12:00:00Z`);
  x.setUTCMonth(x.getUTCMonth() + n);
  return x.toISOString().slice(0, 10);
}

const prettyDate = (d) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

function addPeriod(d, repeat) {
  const x = new Date(`${d}T12:00:00Z`);
  if (repeat === 'monthly') x.setUTCMonth(x.getUTCMonth() + 1);
  if (repeat === 'yearly') x.setUTCFullYear(x.getUTCFullYear() + 1);
  return x.toISOString().slice(0, 10);
}

export { addDays, addMonths, prettyDate, addPeriod };
