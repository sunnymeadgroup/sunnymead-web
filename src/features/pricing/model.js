// Public package prices are separate from customer invoices and bookkeeping.
export const PRICING_KEY = "website_pricing";
export const DEFAULT_PRICING = {
  starter: { setup: 300, monthly: 30 },
  business: { setup: 500, monthly: 50 },
  plus: { setup: 750, monthly: 70 }
};
export function validPricing(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const prices = {};
  for (const id of Object.keys(DEFAULT_PRICING)) {
    const plan = input[id];
    if (!plan || typeof plan !== "object" || Array.isArray(plan)) return null;
    prices[id] = {};
    for (const field of ["setup", "monthly"]) {
      const value = plan[field];
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 999999.99 ||
          Math.abs(value * 100 - Math.round(value * 100)) > 0.000001) return null;
      prices[id][field] = Math.round(value * 100) / 100;
    }
  }
  return prices;
}

