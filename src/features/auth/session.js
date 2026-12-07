const COOKIE = 'sm_admin';

const DAYS_30 = 60 * 60 * 24 * 30;

const sessionSecret = (env) => env.ADMIN_SESSION_SECRET || env.ADMIN_PASSWORD;

async function hmac(secret, text) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

const GOOGLE_NONCE_COOKIE = 'sm_google_nonce';

const allowedEmails = (env) =>
  String(env.ADMIN_GOOGLE_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

const googleEnabled = (env) => !!env.GOOGLE_CLIENT_ID && allowedEmails(env).length > 0;

const sessionCookie = (token) =>
  `${COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${DAYS_30}; HttpOnly; Secure; SameSite=Strict`;

function readCookie(request, name) {
  try {
    const item = (request.headers.get('cookie') || '')
      .split(';')
      .map((s) => s.trim())
      .find((s) => s.startsWith(name + '='));
    return item ? decodeURIComponent(item.slice(name.length + 1)) : '';
  } catch {
    return '';
  }
}

function decodeBase64Url(value) {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('Invalid encoding');
  const raw = value.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(raw + '='.repeat((4 - (raw.length % 4)) % 4)), (c) =>
    c.charCodeAt(0),
  );
}

const decodeJson = (value) => JSON.parse(new TextDecoder().decode(decodeBase64Url(value)));

const encodeEmail = (email) =>
  btoa(email).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function loggedIn(request, env) {
  if (!sessionSecret(env)) return false;
  const parts = readCookie(request, COOKIE).split('.');
  if (parts[0] === 'google' && parts.length === 4) {
    const [, expires, encodedEmail, sig] = parts;
    if (!/^\d+$/.test(expires) || Date.now() / 1000 >= Number(expires)) return false;
    try {
      const email = new TextDecoder().decode(decodeBase64Url(encodedEmail));
      return (
        googleEnabled(env) &&
        allowedEmails(env).includes(email) &&
        safeEqual(sig, await hmac(sessionSecret(env), `google.${expires}.${encodedEmail}`))
      );
    } catch {
      return false;
    }
  }
  return false; // Password sessions are no longer accepted.
}

export {
  COOKIE,
  DAYS_30,
  sessionSecret,
  hmac,
  safeEqual,
  GOOGLE_NONCE_COOKIE,
  allowedEmails,
  googleEnabled,
  sessionCookie,
  readCookie,
  decodeBase64Url,
  decodeJson,
  encodeEmail,
  loggedIn,
};
