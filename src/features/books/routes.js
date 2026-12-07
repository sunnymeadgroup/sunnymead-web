import { load, save } from './repository.js';
import { json } from '../../shared/http.js';
import { COLLECTIONS, tidy } from './model.js';
import { date, clean } from '../../shared/validation.js';
import { addPeriod } from '../../shared/dates.js';

async function dataGet({ request, env, registry, venture }) {
  const data = await load(env);
  return json({ ...data, venture, company: registry.company });
}

async function saveAction({ request, env, registry, venture }) {
  const { collection, item } = await request.json().catch(() => ({}));
  if (!COLLECTIONS.includes(collection) || !item) return json({ error: 'Bad request' }, 400);
  const data = await load(env);
  if (collection === 'ledger' && (!date(item.date) || !(Number(item.amount) > 0)))
    return json({ error: 'Enter a date and an amount greater than zero.' }, 400);
  const row = tidy(collection, item);
  if (
    collection === 'ledger' &&
    (row.vat > row.amount || Number(item.vat || 0) < 0 || Number(item.vat || 0) > row.amount)
  )
    return json({ error: 'VAT included must be between zero and the gross amount.' }, 400);
  if (collection === 'ledger' && row.reconciled && !row.paid)
    return json({ error: 'Mark the transaction paid before matching it to a statement.' }, 400);
  const i = data[collection].findIndex((x) => x.id === row.id);
  if (collection === 'sites') {
    if (i >= 0) {
      row.jobNumber = data.sites[i].jobNumber;
      if (data.sites[i].createdAt) row.createdAt = data.sites[i].createdAt;
    } else {
      row.jobNumber = data.nextJobNumber++;
      row.createdAt = new Date().toISOString();
    }
  }
  if (collection === 'ledger' && i >= 0 && data.invoices.some((inv) => inv.ledgerId === row.id)) {
    const old = data.ledger[i];
    if (
      row.amount !== old.amount ||
      row.type !== old.type ||
      row.date !== old.date ||
      row.vat !== (old.vat || 0) ||
      row.treatment !== (old.treatment || 'trading')
    )
      return json(
        {
          error:
            'Invoice amounts and dates cannot be changed through an entry. Create a replacement invoice instead.',
        },
        409,
      );
  }
  if (i >= 0) data[collection][i] = row;
  else data[collection].push(row);
  await save(env, data);
  return json({ ok: true, item: row });
}

async function deleteAction({ request, env, registry, venture }) {
  const { collection, id } = await request.json().catch(() => ({}));
  if (!COLLECTIONS.includes(collection)) return json({ error: 'Bad request' }, 400);
  const data = await load(env);
  if (collection === 'ledger' && data.invoices.some((inv) => inv.ledgerId === id))
    return json({ error: 'This entry belongs to an invoice. Keep it with the invoice.' }, 409);
  data[collection] = data[collection].filter((x) => x.id !== id);
  await save(env, data);
  return json({ ok: true });
}

async function reminderDoneAction({ request, env, registry, venture }) {
  const { id } = await request.json().catch(() => ({}));
  const data = await load(env);
  const r = data.reminders.find((x) => x.id === id);
  if (!r) return json({ error: 'Not found' }, 404);
  if (r.repeat === 'none' || !r.due) data.reminders = data.reminders.filter((x) => x.id !== id);
  else r.due = addPeriod(r.due, r.repeat);
  await save(env, data);
  return json({ ok: true });
}

async function monthlyFeesAction({ request, env, registry, venture }) {
  return json(
    { error: 'Create an invoice to record monthly income, so fees are not counted twice.' },
    410,
  );
}

async function businessAction({ request, env, registry, venture }) {
  const b = await request.json().catch(() => ({}));
  const data = await load(env);
  const keep = data.business.nextNumber;
  data.business = {
    name: clean(b.name, 100),
    address: clean(b.address, 300),
    email: clean(b.email, 120),
    phone: clean(b.phone, 30),
    bankName: clean(b.bankName, 60),
    accountName: clean(b.accountName, 80),
    sortCode: clean(b.sortCode, 12),
    accountNumber: clean(b.accountNumber, 12),
    payDays: Math.min(90, Math.max(0, parseInt(b.payDays, 10) || 14)),
    buildTerms: clean(b.buildTerms, 300),
    footer: clean(b.footer, 300),
    nextNumber: Math.max(1, parseInt(b.nextNumber, 10) || keep || 1),
  };
  await save(env, data);
  return json({ ok: true });
}

export { dataGet, saveAction, deleteAction, reminderDoneAction, monthlyFeesAction, businessAction };
