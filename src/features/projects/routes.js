import { json } from '../../shared/http.js';
import { load, save } from '../books/repository.js';

async function projectsGet({ request, env }) {
  const data = await env.DB.get('data', 'json');
  if (!data) return json({ error: 'Projects are not available yet' }, 503);
  const projects = (data.sites || [])
    .filter((site) => site.status === 'demo' || (!site.own && site.status === 'live'))
    .filter((site) => {
      try {
        return ['http:', 'https:'].includes(new URL(site.url).protocol);
      } catch {
        return false;
      }
    })
    .map(({ id, name, url, status }) => ({ id, name, url, status }));
  return json({ projects });
}

async function checkAction({ request, env, registry, venture }) {
  const { id } = await request.json().catch(() => ({}));
  const data = await load(env);
  const s = data.sites.find((x) => x.id === id);
  if (!s || !/^https?:\/\//.test(s.url))
    return json({ error: 'No web address saved for this site' }, 400);
  const t0 = Date.now();
  let result;
  try {
    const res = await fetch(s.url, {
      method: 'GET',
      redirect: 'follow',
      headers: { 'user-agent': 'Sunnymead uptime check' },
      signal: AbortSignal.timeout(10000),
    });
    result = { ok: res.ok, status: res.status, ms: Date.now() - t0, at: new Date().toISOString() };
  } catch (e) {
    result = {
      ok: false,
      status: 0,
      ms: Date.now() - t0,
      at: new Date().toISOString(),
      error: String(e.message || e).slice(0, 120),
    };
  }
  s.lastCheck = result;
  await save(env, data);
  return json(result);
}

export { projectsGet, checkAction };
