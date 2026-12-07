import { PRICING_KEY, DEFAULT_PRICING, validPricing } from './model.js';
import { json } from '../../shared/http.js';

async function pricingGet({ request, env }) {
  try {
    const stored = await env.DB.get(PRICING_KEY, 'json');
    const prices = stored === null ? DEFAULT_PRICING : validPricing(stored);
    if (!prices) return json({ error: 'Website prices are temporarily unavailable.' }, 503);
    return json({ prices });
  } catch {
    return json({ error: 'Could not load website prices.' }, 503);
  }
}

async function pricingAction({ request, env }) {
  const ventureId = new URL(request.url).searchParams.get('venture') || 'sunnymead-web';
  if (ventureId !== 'sunnymead-web')
    return json({ error: 'Select Sunnymead Web to edit website prices.' }, 403);
  const input = await request.json().catch(() => null);
  const prices = validPricing(input && input.prices);
  if (!prices)
    return json(
      {
        error:
          'Enter all six prices between £0 and £999,999.99, using no more than two decimal places.',
      },
      400,
    );
  try {
    await env.DB.put(PRICING_KEY, JSON.stringify(prices));
    return json({ ok: true, prices });
  } catch {
    return json({ error: 'Could not save website prices. Please try again.' }, 503);
  }
}

export { pricingGet, pricingAction };
