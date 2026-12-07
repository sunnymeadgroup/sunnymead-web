import { normaliseProjectJobs } from '../projects/model.js';
import { SEED } from './seed.js';

async function load(env) {
  const data = await env.DB.get('data', 'json');
  if (data) {
    data.invoices = data.invoices || [];
    data.audit = data.audit || [];
    data.business = {
      name: 'Sunnymead Web',
      email: 'web@sunnymeadgroup.co.uk',
      payDays: 14,
      buildTerms: '£150 deposit to start, £150 when you are happy with the website.',
      nextNumber: 1,
      ...(data.business || {}),
    };
    if (normaliseProjectJobs(data)) await env.DB.put('data', JSON.stringify(data));
    return data;
  }
  const seed =
    env.VENTURE && env.VENTURE.id !== 'sunnymead-web'
      ? {
          sites: [],
          ledger: [],
          reminders: [],
          invoices: [],
          business: {
            name: env.VENTURE.name,
            email: '',
            legalName: 'Sunnymead Group Ltd',
            payDays: 14,
            nextNumber: 1,
            invoicePrefix: env.VENTURE.prefix,
            buildTerms: '',
          },
          created: new Date().toISOString().slice(0, 10),
        }
      : SEED();
  seed.sites.forEach((site) => {
    site.createdAt = new Date().toISOString();
  });
  normaliseProjectJobs(seed);
  await env.DB.put('data', JSON.stringify(seed));
  return seed;
}

async function save(env, data) {
  const before = await env.DB.get('data', 'json');
  const audit = data.audit || [];
  const changed = [];
  for (const collection of ['ledger', 'invoices', 'sites', 'reminders']) {
    const previous = new Map((before?.[collection] || []).map((r) => [r.id, r]));
    for (const row of data[collection] || []) {
      const old = previous.get(row.id);
      if (JSON.stringify(old) !== JSON.stringify(row))
        changed.push({ collection, id: row.id, before: old || null, after: row });
      previous.delete(row.id);
    }
    for (const [id, row] of previous) changed.push({ collection, id, before: row, after: null });
  }
  if (JSON.stringify(before?.business) !== JSON.stringify(data.business))
    changed.push({
      collection: 'settings',
      before: before?.business || null,
      after: data.business,
    });
  if (changed.length)
    audit.push({ at: new Date().toISOString(), actor: env.ACTOR || 'Admin', changes: changed });
  data.audit = audit;
  await env.DB.put('data', JSON.stringify(data));
}

export { load, save };
