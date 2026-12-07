import { decodeJson, decodeBase64Url } from '../../features/auth/session.js';

let googleKeys = { keys: [], expires: 0 };

async function verifyGoogleToken(token, clientId, nonce) {
  if (typeof token !== 'string' || token.length > 12000) throw new Error('Invalid token');
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Invalid token');
  const header = decodeJson(parts[0]);
  const claims = decodeJson(parts[1]);
  const now = Math.floor(Date.now() / 1000);
  if (
    header.alg !== 'RS256' ||
    typeof header.kid !== 'string' ||
    !['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss) ||
    claims.aud !== clientId ||
    (claims.azp && claims.azp !== clientId) ||
    !Number.isFinite(claims.exp) ||
    claims.exp <= now ||
    !Number.isFinite(claims.iat) ||
    claims.iat > now + 60 ||
    typeof claims.sub !== 'string' ||
    !claims.sub ||
    claims.email_verified !== true ||
    typeof claims.email !== 'string' ||
    claims.nonce !== nonce
  )
    throw new Error('Invalid token');
  if (googleKeys.expires <= Date.now() || !googleKeys.keys.some((k) => k.kid === header.kid)) {
    const response = await fetch('https://www.googleapis.com/oauth2/v3/certs', {
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error('Google verification unavailable');
    const data = await response.json();
    if (!Array.isArray(data.keys)) throw new Error('Invalid Google keys');
    const maxAge = Number(
      (response.headers.get('cache-control') || '').match(/max-age=(\d+)/)?.[1] || 300,
    );
    googleKeys = { keys: data.keys, expires: Date.now() + Math.min(maxAge, 86400) * 1000 };
  }
  const jwk = googleKeys.keys.find((k) => k.kid === header.kid && k.kty === 'RSA');
  if (!jwk) throw new Error('Unknown Google key');
  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    decodeBase64Url(parts[2]),
    new TextEncoder().encode(parts[0] + '.' + parts[1]),
  );
  if (!valid) throw new Error('Invalid signature');
  return claims;
}

export { googleKeys, verifyGoogleToken };
