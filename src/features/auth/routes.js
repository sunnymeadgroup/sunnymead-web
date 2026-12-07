import {
  googleEnabled,
  hmac,
  sessionSecret,
  GOOGLE_NONCE_COOKIE,
  readCookie,
  safeEqual,
  allowedEmails,
  DAYS_30,
  encodeEmail,
  sessionCookie,
  COOKIE,
} from './session.js';
import { json } from '../../shared/http.js';
import { verifyGoogleToken } from '../../integrations/google/token.js';

async function authConfigGet({ request, env }) {
  if (!googleEnabled(env)) return json({ googleEnabled: false });
  const expires = Math.floor(Date.now() / 1000) + 600;
  const challenge = `${expires}.${crypto.randomUUID()}`;
  const nonce = `${challenge}.${await hmac(sessionSecret(env), 'nonce.' + challenge)}`;
  return json({ googleEnabled: true, clientId: env.GOOGLE_CLIENT_ID, nonce }, 200, {
    'set-cookie': `${GOOGLE_NONCE_COOKIE}=${nonce}; Path=/api; Max-Age=600; HttpOnly; Secure; SameSite=Strict`,
  });
}

async function googleLoginAction({ request, env }) {
  if (!googleEnabled(env)) return json({ error: 'Google sign-in is not configured yet.' }, 503);
  if (
    request.headers.get('origin') !== new URL(request.url).origin ||
    !(request.headers.get('content-type') || '').startsWith('application/json')
  ) {
    return json({ error: 'Please sign in from the admin page.' }, 403);
  }
  const nonce = readCookie(request, GOOGLE_NONCE_COOKIE);
  const [expires, random, sig] = nonce.split('.');
  if (
    !/^\d+$/.test(expires || '') ||
    Number(expires) <= Date.now() / 1000 ||
    !random ||
    !sig ||
    !safeEqual(sig, await hmac(sessionSecret(env), `nonce.${expires}.${random}`))
  ) {
    return json({ error: 'Sign-in expired. Refresh the page and try again.' }, 401);
  }
  const { credential } = await request.json().catch(() => ({}));
  let claims;
  try {
    claims = await verifyGoogleToken(credential, env.GOOGLE_CLIENT_ID, nonce);
  } catch {
    return json({ error: 'Could not verify Google sign-in. Refresh the page and try again.' }, 401);
  }
  const email = claims.email.trim().toLowerCase();
  if (!allowedEmails(env).includes(email))
    return json({ error: 'This Google account does not have admin access.' }, 403);
  const sessionExpires = Math.floor(Date.now() / 1000) + DAYS_30;
  const payload = `google.${sessionExpires}.${encodeEmail(email)}`;
  const token = `${payload}.${await hmac(sessionSecret(env), payload)}`;
  const headers = new Headers({ 'set-cookie': sessionCookie(token) });
  headers.append(
    'set-cookie',
    `${GOOGLE_NONCE_COOKIE}=; Path=/api; Max-Age=0; HttpOnly; Secure; SameSite=Strict`,
  );
  headers.set('content-type', 'application/json');
  headers.set('cache-control', 'no-store');
  return new Response(JSON.stringify({ ok: true }), { headers });
}

async function loginAction({ request, env }) {
  return json({ error: 'Use Google sign-in. Password login has been removed.' }, 410);
}

async function logoutAction({ request, env }) {
  return json({ ok: true }, 200, {
    'set-cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`,
  });
}

export { authConfigGet, googleLoginAction, loginAction, logoutAction };
