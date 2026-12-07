// Dependencies are explicit; this feature has no import of the application entry point.
export function createPricing(context) {
  function showPricing(prices) {
    Object.keys(context.pricingPlans).forEach(function (id) {
      ['setup', 'monthly'].forEach(function (field) {
        context.$('price-' + id + '-' + field).value = prices[id][field];
      });
    });
    pricingPreview();
  }

  function pricingPreview() {
    Object.keys(context.pricingPlans).forEach(function (id) {
      var input = context.$('price-' + id + '-setup'),
        pennies = Math.round(Number(input.value) * 100);
      var first = Math.floor(pennies / 2);
      context.$('price-' + id + '-split').textContent =
        input.value !== '' && input.validity.valid
          ? context.gbp(first / 100) +
            ' to start, ' +
            context.gbp((pennies - first) / 100) +
            " when you're happy."
          : '';
    });
  }

  function loadPricing() {
    var version = ++context.pricingVersion;
    context.$('pricingFields').disabled = true;
    context.$('pricingRetry').hidden = true;
    context.$('pricingMsg').textContent = 'Loading website prices…';
    return context
      .api('pricing')
      .then(function (r) {
        if (version !== context.pricingVersion || context.activeVenture !== 'sunnymead-web') return;
        if (r.error || !r.prices) throw new Error(r.error || 'Could not load website prices.');
        showPricing(r.prices);
        context.$('pricingFields').disabled = false;
        context.$('pricingMsg').textContent = '';
      })
      .catch(function (err) {
        if (version !== context.pricingVersion || context.activeVenture !== 'sunnymead-web') return;
        context.$('pricingMsg').textContent = err.message || 'Could not load prices. Please retry.';
        context.$('pricingRetry').hidden = false;
      });
  }
  return { showPricing, pricingPreview, loadPricing };
}
