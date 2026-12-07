import { clean, num, date } from '../../shared/validation.js';
import { json } from '../../shared/http.js';
import { load, save } from '../books/repository.js';
import { tidy } from '../books/model.js';
import { addDays, addMonths, prettyDate } from '../../shared/dates.js';

async function invoiceCreateAction({ request, env, registry, venture }) {
  const input = await request.json().catch(() => ({}));
  const customer = clean(input.customer, 120),
    description = clean(input.description, 500);
  const amount = num(input.amount),
    issued = date(input.date),
    due = date(input.due);
  if (!customer || !description || !(amount > 0) || !issued || !due || due < issued)
    return json(
      { error: 'Add a customer, description, positive amount and valid invoice/due dates.' },
      400,
    );
  const data = await load(env);
  const next = Math.max(1, Number(data.business.nextNumber) || 1);
  const number = venture.prefix + String(next).padStart(4, '0');
  if (data.invoices.some((i) => i.number === number))
    return json({ error: 'This invoice number exists. Update the next number in Settings.' }, 409);
  data.business.nextNumber = next + 1;
  const id = crypto.randomUUID(),
    ledgerId = crypto.randomUUID();
  if (Number(input.vat || 0) < 0 || Number(input.vat || 0) > amount)
    return json({ error: 'VAT included must be between zero and the invoice total.' }, 400);
  const vat = Math.max(0, Math.min(amount, num(input.vat)));
  data.invoices.push({
    id,
    number,
    kind: 'general',
    site: '',
    customer,
    customerAddress: clean(input.customerAddress, 300),
    customerEmail: clean(input.customerEmail, 120),
    date: issued,
    due,
    lines: [{ desc: description, amount }],
    total: amount,
    vat,
    note: clean(input.note, 500),
    ledgerId,
    issuer: {
      ...data.business,
      name: venture.name,
      legalName: registry.company.name,
      companyNumber: registry.company.companyNumber,
      registeredAddress: registry.company.registeredAddress,
    },
  });
  data.ledger.push(
    tidy('ledger', {
      id: ledgerId,
      date: issued,
      due,
      type: 'in',
      amount,
      vat,
      counterparty: customer,
      description: 'Invoice ' + number + ': ' + description,
      category: 'Sales',
      paid: false,
      ref: 'inv-' + id,
    }),
  );
  await save(env, data);
  return json({ ok: true, id, number });
}

async function invoiceAction({ request, env, registry, venture }) {
  const { site: siteId, kind } = await request.json().catch(() => ({}));
  const data = await load(env);
  const s = data.sites.find((x) => x.id === siteId);
  if (!s) return json({ error: 'Project not found' }, 404);
  const today = new Date().toISOString().slice(0, 10);
  const mine = data.invoices.filter((i) => i.site === s.id);
  let lines,
    periodFrom = '',
    periodTo = '',
    note = '';
  if (kind === 'build') {
    if (mine.some((i) => i.kind === 'build'))
      return json({ error: 'This project already has a build invoice' }, 409);
    if (!(s.build > 0)) return json({ error: 'Add a build price to this project first' }, 400);
    lines = [{ desc: `Website design and build: ${s.name}`, amount: s.build }];
    note = data.business.buildTerms || '';
  } else if (kind === 'sub') {
    if (!(s.monthly > 0)) return json({ error: 'Add a monthly fee to this project first' }, 400);
    const last = mine
      .filter((i) => i.kind === 'sub')
      .sort((a, b) => b.periodTo.localeCompare(a.periodTo))[0];
    periodFrom = last ? addDays(last.periodTo, 1) : s.subStart || s.liveSince || today;
    periodTo = addDays(addMonths(periodFrom, 3), -1);
    lines = [
      {
        desc: `Website hosting, care and updates: ${s.name}, ${prettyDate(periodFrom)} to ${prettyDate(periodTo)} (3 months at £${s.monthly} a month)`,
        amount: Math.round(s.monthly * 3 * 100) / 100,
      },
    ];
  } else return json({ error: 'Bad invoice type' }, 400);
  data.business.nextNumber = data.business.nextNumber || 1;
  const number = `${venture.prefix}${String(data.business.nextNumber).padStart(4, '0')}`;
  if (data.invoices.some((i) => i.number === number))
    return json(
      { error: 'This invoice number already exists. Update the next number in Settings.' },
      409,
    );
  data.business.nextNumber++;
  const total = lines.reduce((a, l) => a + l.amount, 0);
  const id = crypto.randomUUID().slice(0, 8);
  const ledgerId = crypto.randomUUID().slice(0, 8);
  const due = addDays(today, Number(data.business.payDays || 14));
  data.invoices.push({
    id,
    number,
    site: s.id,
    kind,
    date: today,
    due,
    lines,
    total,
    periodFrom,
    periodTo,
    note,
    ledgerId,
    issuer: {
      ...data.business,
      name: venture.name,
      legalName: registry.company.name,
      companyNumber: registry.company.companyNumber,
      registeredAddress: registry.company.registeredAddress,
    },
  });
  data.ledger.push(
    tidy('ledger', {
      id: ledgerId,
      date: today,
      type: 'in',
      amount: total,
      category: kind === 'build' ? 'Build' : 'Maintenance',
      site: s.id,
      description: `Invoice ${number}: ${kind === 'build' ? 'website build' : '3 months care'}`,
      paid: false,
      ref: `inv-${id}`,
    }),
  );
  await save(env, data);
  return json({ ok: true, id, number });
}

async function invoiceDeleteAction({ request, env, registry, venture }) {
  const { id } = await request.json().catch(() => ({}));
  const data = await load(env);
  const inv = data.invoices.find((i) => i.id === id);
  if (!inv) return json({ error: 'Not found' }, 404);
  const payment = data.ledger.find((l) => l.id === inv.ledgerId);
  if (payment && (payment.paid || payment.reconciled))
    return json(
      {
        error:
          'A paid or statement-matched invoice cannot be undone. Review its payment record first.',
      },
      409,
    );
  data.invoices = data.invoices.filter((i) => i.id !== id);
  data.ledger = data.ledger.filter((l) => l.id !== inv.ledgerId);
  await save(env, data);
  return json({ ok: true });
}

export { invoiceCreateAction, invoiceAction, invoiceDeleteAction };
