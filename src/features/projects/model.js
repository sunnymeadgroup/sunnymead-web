function normaliseProjectJobs(data) {
  data.sites = data.sites || [];
  let changed = false;
  const used = new Set();
  let next = Math.max(
    1,
    Number.isSafeInteger(data.nextJobNumber) ? data.nextJobNumber : 1,
    ...data.sites.map((s) =>
      Number.isSafeInteger(s.jobNumber) && s.jobNumber > 0 ? s.jobNumber + 1 : 1,
    ),
  );
  for (const site of data.sites) {
    if (!Number.isSafeInteger(site.jobNumber) || site.jobNumber < 1 || used.has(site.jobNumber)) {
      // Initial numbering follows the saved project order.
      const initialMigration = !data.sites.some(
        (s) => Number.isSafeInteger(s.jobNumber) && s.jobNumber > 0,
      );
      if (initialMigration) next = 1;
      site.jobNumber = next++;
      changed = true;
    }
    used.add(site.jobNumber);
    if (!site.createdAt) {
      const creation = (data.audit || [])
        .filter((event) =>
          (event.changes || []).some(
            (change) =>
              change.collection === 'sites' &&
              change.id === site.id &&
              !change.before &&
              change.after,
          ),
        )
        .map((event) => event.at)
        .filter((at) => Number.isFinite(Date.parse(at)))
        .sort()[0];
      if (creation) {
        site.createdAt = creation;
        changed = true;
      }
    }
  }
  if (data.nextJobNumber !== next) {
    data.nextJobNumber = next;
    changed = true;
  }
  return changed;
}

export { normaliseProjectJobs };
