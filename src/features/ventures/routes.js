import { json } from '../../shared/http.js';
import { clean, date } from '../../shared/validation.js';
import { load } from '../books/repository.js';
import { scopedEnv } from './repository.js';

async function venturesGet({ request, env, registry }) {
  return json(registry);
}

async function venturesAction({ request, env, registry }) {
  const input = await request.json().catch(() => ({}));
  const name = clean(input.name, 100);
  if (!name) return json({ error: 'Enter a trading name.' }, 400);
  if (registry.ventures.some((v) => v.name.toLowerCase() === name.toLowerCase()))
    return json({ error: 'That trading name already exists.' }, 409);
  const prefix = clean(input.prefix, 8)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (!prefix || registry.ventures.some((v) => v.prefix === prefix))
    return json({ error: 'Choose a unique invoice prefix, for example MB.' }, 400);
  const venture = {
    id: crypto.randomUUID(),
    name,
    prefix,
    kind: 'general',
    status: input.status === 'planned' ? 'planned' : 'active',
  };
  registry.ventures.push(venture);
  await env.DB.put('books_ventures', JSON.stringify(registry));
  return json({ ok: true, venture });
}

async function ventureStatusAction({ request, env, registry }) {
  const input = await request.json().catch(() => ({}));
  const selected = registry.ventures.find((v) => v.id === input.id);
  if (!selected || !['active', 'planned'].includes(input.status))
    return json({ error: 'Choose a trading name and status.' }, 400);
  selected.status = input.status;
  await env.DB.put('books_ventures', JSON.stringify(registry));
  return json({ ok: true });
}

async function companySettingsAction({ request, env, registry }) {
  const input = await request.json().catch(() => ({}));
  if (!date('2000-' + input.yearStart))
    return json({ error: 'Enter a valid year start in MM-DD format.' }, 400);
  registry.company = {
    name: clean(input.name, 120) || 'Sunnymead Group Ltd',
    companyNumber: clean(input.companyNumber, 30),
    registeredAddress: clean(input.registeredAddress, 300),
    yearStart: input.yearStart,
  };
  await env.DB.put('books_ventures', JSON.stringify(registry));
  return json({ ok: true });
}

async function companyDataGet({ request, env, registry }) {
  const books = await Promise.all(
    registry.ventures.map(async (venture) => ({
      venture,
      data: await load(scopedEnv(env, venture)),
    })),
  );
  return json({ ...registry, books });
}

export { venturesGet, venturesAction, ventureStatusAction, companySettingsAction, companyDataGet };
