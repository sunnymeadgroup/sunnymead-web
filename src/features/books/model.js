import { clean, num, date } from '../../shared/validation.js';

const COLLECTIONS = ['sites', 'ledger', 'reminders'];

function tidy(collection, item) {
  const id = clean(item.id, 40) || crypto.randomUUID().slice(0, 8);
  if (collection === 'sites') {
    return {
      id,
      name: clean(item.name, 80),
      client: clean(item.client, 120),
      url: clean(item.url, 300),
      status: ['demo', 'live', 'paused', 'ended'].includes(item.status) ? item.status : 'demo',
      own: !!item.own,
      build: num(item.build),
      monthly: num(item.monthly),
      depositPaid: !!item.depositPaid,
      balancePaid: !!item.balancePaid,
      liveSince: date(item.liveSince),
      domain: clean(item.domain, 120),
      registrar: clean(item.registrar, 60),
      domainRenews: date(item.domainRenews),
      subStart: date(item.subStart),
      phone: clean(item.phone, 30),
      email: clean(item.email, 120),
      repo: clean(item.repo, 120),
      notes: clean(item.notes, 2000),
      lastCheck: item.lastCheck || null,
    };
  }
  if (collection === 'ledger') {
    return {
      id,
      date: date(item.date) || new Date().toISOString().slice(0, 10),
      type: item.type === 'out' ? 'out' : 'in',
      amount: Math.abs(num(item.amount)),
      category: clean(item.category, 40) || 'Other',
      site: clean(item.site, 40),
      description: clean(item.description, 300),
      paid: !!item.paid,
      ref: clean(item.ref, 60),
      counterparty: clean(item.counterparty, 120),
      account: clean(item.account, 80),
      paidDate: date(item.paidDate),
      due: date(item.due),
      receipt: clean(item.receipt, 250),
      reconciled: !!item.reconciled,
      treatment: ['trading', 'asset', 'finance', 'transfer'].includes(item.treatment)
        ? item.treatment
        : 'trading',
      vat: Math.max(0, Math.min(Math.abs(num(item.amount)), num(item.vat))),
    };
  }
  return {
    id,
    title: clean(item.title, 120),
    due: date(item.due),
    repeat: ['none', 'monthly', 'yearly'].includes(item.repeat) ? item.repeat : 'none',
    notes: clean(item.notes, 500),
  };
}

export { COLLECTIONS, tidy };
