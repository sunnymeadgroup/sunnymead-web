import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/[[path]].js';
import { hmac } from '../src/features/auth/session.js';
import { normaliseProjectJobs } from '../src/features/projects/model.js';

async function fixture() {
  const records = new Map(),
    env = {
      ADMIN_SESSION_SECRET: 'test-only-architecture-secret',
      GOOGLE_CLIENT_ID: 'test',
      ADMIN_GOOGLE_EMAILS: 'owner@example.com',
      DB: {
        get: async (k, t) =>
          records.has(k) ? (t === 'json' ? JSON.parse(records.get(k)) : records.get(k)) : null,
        put: async (k, v) => records.set(k, v),
      },
    };
  const payload = `google.${Math.floor(Date.now() / 1000) + 3600}.${btoa('owner@example.com').replace(/=+$/, '')}`,
    token = payload + '.' + (await hmac(env.ADMIN_SESSION_SECRET, payload));
  const request = (route, method = 'GET', body, venture = 'sunnymead-web', authenticated = true) =>
    onRequest({
      env,
      params: { path: route },
      request: new Request('https://example.com/api/' + route + '?venture=' + venture, {
        method,
        headers: {
          'content-type': 'application/json',
          origin: 'https://example.com',
          ...(authenticated ? { cookie: 'sm_admin=' + token } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
    });
  return { request, records, env };
}
test('public pricing is readable but bookkeeping and writes require a valid session', async () => {
  const { request } = await fixture();
  assert.equal((await request('pricing', 'GET', null, 'sunnymead-web', false)).status, 200);
  assert.equal((await request('data', 'GET', null, 'sunnymead-web', false)).status, 401);
  assert.equal(
    (await request('save', 'POST', { collection: 'ledger', item: {} }, 'sunnymead-web', false))
      .status,
    401,
  );
});
test('invoice creation, protected ledger and paid invoice guard survive feature routing', async () => {
  const { request } = await fixture();
  let result = await request('invoice-create', 'POST', {
    customer: 'QA customer',
    description: 'Website',
    amount: 300,
    date: '2026-12-01',
    due: '2026-12-15',
  });
  assert.equal(result.status, 200);
  const invoice = await result.json();
  let data = await (await request('data')).json();
  assert.equal(data.invoices.length, 1);
  assert.equal(data.ledger.length, 1);
  assert.equal(data.ledger[0].amount, 300);
  assert.equal(
    (
      await request('save', 'POST', {
        collection: 'ledger',
        item: { ...data.ledger[0], amount: 500 },
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await request('save', 'POST', {
        collection: 'ledger',
        item: { ...data.ledger[0], paid: true },
      })
    ).status,
    200,
  );
  assert.equal((await request('invoice-delete', 'POST', { id: invoice.id })).status, 409);
  data = await (await request('data')).json();
  assert.equal(data.invoices.length, 1);
  assert.ok(data.audit.length >= 2);
});
test('venture storage is isolated and public projects omit bookkeeping fields', async () => {
  const { request } = await fixture();
  await request('data');
  const created = await (
    await request('ventures', 'POST', { name: 'Test venture', prefix: 'TV' })
  ).json();
  const other = await (await request('data', 'GET', null, created.venture.id)).json();
  assert.deepEqual(other.sites, []);
  const publicData = await (await request('projects', 'GET', null, 'sunnymead-web', false)).json();
  assert.ok(publicData.projects.length);
  for (const project of publicData.projects)
    assert.deepEqual(Object.keys(project).sort(), ['id', 'name', 'status', 'url']);
});
test('project numbering preserves valid numbers and is stable on repeated loads', () => {
  const data = { sites: [{ id: 'a', jobNumber: 3 }, { id: 'b', jobNumber: 3 }, { id: 'c' }] };
  normaliseProjectJobs(data);
  assert.equal(data.sites[0].jobNumber, 3);
  assert.equal(new Set(data.sites.map((s) => s.jobNumber)).size, 3);
  assert.equal(normaliseProjectJobs(data), false);
});
