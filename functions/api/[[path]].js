import { json } from '../../src/shared/http.js';
import { pricingGet, pricingAction } from '../../src/features/pricing/routes.js';
import { projectsGet, checkAction } from '../../src/features/projects/routes.js';
import {
  sessionSecret,
  loggedIn,
  readCookie,
  COOKIE,
  decodeBase64Url,
} from '../../src/features/auth/session.js';
import {
  authConfigGet,
  googleLoginAction,
  loginAction,
  logoutAction,
} from '../../src/features/auth/routes.js';
import { ventureRegistry, scopedEnv } from '../../src/features/ventures/repository.js';
import {
  venturesGet,
  venturesAction,
  ventureStatusAction,
  companySettingsAction,
  companyDataGet,
} from '../../src/features/ventures/routes.js';
import {
  dataGet,
  saveAction,
  deleteAction,
  reminderDoneAction,
  monthlyFeesAction,
  businessAction,
} from '../../src/features/books/routes.js';
import {
  invoiceCreateAction,
  invoiceAction,
  invoiceDeleteAction,
} from '../../src/features/invoices/routes.js';

async function onRequest({ request, env, params }) {
  const path = '/' + [].concat(params.path || []).join('/');
  const method = request.method;
  if (!env.DB)
    return json(
      { error: 'The DB storage is not connected yet. Add a KV binding called DB in Cloudflare.' },
      500,
    );
  if (path === '/pricing' && method === 'GET') return pricingGet({ request, env });
  // Only public presentation fields leave the admin data store.
  if (path === '/projects' && method === 'GET') return projectsGet({ request, env });
  if (!sessionSecret(env))
    return json(
      {
        error:
          'Set ADMIN_SESSION_SECRET in Cloudflare. The existing ADMIN_PASSWORD secret can also sign sessions.',
      },
      500,
    );

  if (path === '/auth-config' && method === 'GET') return authConfigGet({ request, env });

  if (path === '/google-login' && method === 'POST') return googleLoginAction({ request, env });

  if (path === '/login') return loginAction({ request, env });

  if (path === '/logout') return logoutAction({ request, env });

  if (!(await loggedIn(request, env))) return json({ error: 'Please log in' }, 401);

  if (
    method === 'POST' &&
    (request.headers.get('origin') !== new URL(request.url).origin ||
      !(request.headers.get('content-type') || '').startsWith('application/json'))
  ) {
    return json({ error: 'Submit changes from the books page.' }, 403);
  }
  if (path === '/pricing' && method === 'POST') return pricingAction({ request, env });
  const registry = await ventureRegistry(env);
  if (path === '/ventures' && method === 'GET') return venturesGet({ request, env, registry });
  if (path === '/ventures' && method === 'POST') return venturesAction({ request, env, registry });
  if (path === '/venture-status' && method === 'POST')
    return ventureStatusAction({ request, env, registry });
  if (path === '/company-settings' && method === 'POST')
    return companySettingsAction({ request, env, registry });
  if (path === '/company-data' && method === 'GET')
    return companyDataGet({ request, env, registry });
  const ventureId = new URL(request.url).searchParams.get('venture') || 'sunnymead-web';
  const venture = registry.ventures.find((v) => v.id === ventureId);
  if (!venture) return json({ error: 'Trading name not found.' }, 404);
  const actorParts = readCookie(request, COOKIE).split('.');
  env = scopedEnv(
    { ...env, ACTOR: new TextDecoder().decode(decodeBase64Url(actorParts[2])) },
    venture,
  );

  if (path === '/data' && method === 'GET') return dataGet({ request, env, registry, venture });

  if (path === '/invoice-create' && method === 'POST')
    return invoiceCreateAction({ request, env, registry, venture });

  if (path === '/save' && method === 'POST') return saveAction({ request, env, registry, venture });

  if (path === '/delete' && method === 'POST')
    return deleteAction({ request, env, registry, venture });

  // Mark a reminder done: repeating ones roll forward, one offs are removed.
  if (path === '/reminder-done' && method === 'POST')
    return reminderDoneAction({ request, env, registry, venture });

  if (path === '/monthly-fees') return monthlyFeesAction({ request, env, registry, venture });

  // ----- invoices -----
  // kind "build": invoice 1, the website build.
  // kind "sub": the next 3 months of the monthly fee (invoice 2 is the first one).
  if (path === '/invoice' && method === 'POST')
    return invoiceAction({ request, env, registry, venture });

  if (path === '/invoice-delete' && method === 'POST')
    return invoiceDeleteAction({ request, env, registry, venture });

  if (path === '/business' && method === 'POST')
    return businessAction({ request, env, registry, venture });

  // Check a site is up.
  if (path === '/check' && method === 'POST')
    return checkAction({ request, env, registry, venture });

  return json({ error: 'Not found' }, 404);
}

export { onRequest };

export { DEFAULT_PRICING, validPricing } from '../../src/features/pricing/model.js';
