import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PRICING, validPricing } from '../src/features/pricing/model.js';

test('published plans validate independently of the API runtime', () => {
  assert.deepEqual(validPricing(DEFAULT_PRICING), DEFAULT_PRICING);
  assert.notEqual(validPricing(DEFAULT_PRICING), DEFAULT_PRICING);
});

test('pricing rejects missing plans and invalid monetary amounts', () => {
  assert.equal(validPricing({}), null);
  for (const value of [-1, Infinity, NaN, '300', 0.001, 1000000]) {
    const input = structuredClone(DEFAULT_PRICING);
    input.starter.setup = value;
    assert.equal(validPricing(input), null);
  }
});
