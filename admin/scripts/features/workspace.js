// Dependencies are explicit; this feature has no import of the application entry point.
export function createWorkspace(context) {
  function renderWorkspace() {
    context.$('loginErr').textContent = '';
    context.$('ventureSelect').innerHTML =
      '<option value="company">All trading names · company view</option>' +
      context.ventures
        .map(function (v) {
          return (
            '<option value="' +
            context.esc(v.id) +
            '">' +
            context.esc(v.name) +
            (v.status === 'planned' ? ' · Planned' : '') +
            '</option>'
          );
        })
        .join('');
    context.$('ventureSelect').value = context.activeVenture;
    context.$('ventureHeading').textContent =
      context.activeVenture === 'company' ? context.company.name : context.D.venture.name;
    context.$('murvsWebsite').hidden =
      context.activeVenture === 'company' ||
      !/^murv[’']?s\s+bar$/i.test(context.D.venture.name.trim());
    context.$('ventureSubtitle').textContent =
      context.activeVenture === 'company'
        ? 'Combined bookkeeping across all trading names'
        : 'A trading name of ' +
          context.company.name +
          (context.D.venture.status === 'planned' ? ' · Planned venture' : '');
    var web = context.activeVenture !== 'company' && context.D.venture.kind === 'web';
    document.querySelector('[data-tab="sites"]').hidden = !web;
    document.querySelector('[data-tab="settings"]').hidden = context.activeVenture === 'company';
    document.querySelector('[data-tab="pricing"]').hidden =
      context.activeVenture !== 'sunnymead-web';
    context.$('addEntry').hidden = context.activeVenture === 'company';
    context.$('newInvoice').hidden = context.activeVenture === 'company';
    context.$('ventureStatus').value = context.D.venture.status || 'active';
    context.$('addReminder').hidden = context.activeVenture === 'company';
    var tab = document.querySelector('#tabs .on');
    if (tab && tab.hidden) document.querySelector('[data-tab="overview"]').click();
  }

  function load() {
    var version = ++context.loadVersion;
    return context
      .api('ventures')
      .then(function (registry) {
        if (registry._status === 401) return registry;
        if (registry.error) return registry;
        context.ventures = registry.ventures;
        context.company = registry.company;
        if (
          context.activeVenture !== 'company' &&
          !context.ventures.some(function (v) {
            return v.id === context.activeVenture;
          })
        )
          context.activeVenture = 'sunnymead-web';
        return context.api(context.activeVenture === 'company' ? 'company-data' : 'data');
      })
      .then(function (r) {
        if (version !== context.loadVersion) return;
        if (r.books) {
          var combined = {
            sites: [],
            ledger: [],
            reminders: [],
            invoices: [],
            audit: [],
            business: {},
            company: r.company,
            venture: { name: r.company.name, kind: 'company' },
          };
          r.books.forEach(function (book) {
            ['sites', 'ledger', 'reminders', 'invoices', 'audit'].forEach(function (key) {
              (book.data[key] || []).forEach(function (row) {
                combined[key].push(
                  Object.assign({}, row, {
                    _venture: book.venture.id,
                    _ventureName: book.venture.name,
                  }),
                );
              });
            });
          });
          r = combined;
        }
        if (r._status === 401) {
          context.$('loginForm').style.display = '';
          context.$('app').style.display = 'none';
          context.$('logout').style.display = 'none';
          context.startGoogleLogin();
          return;
        }
        if (r.error) {
          context.$('loginForm').style.display = '';
          context.$('loginErr').textContent = r.error;
          return;
        }
        context.D = r;
        context.$('loginForm').style.display = 'none';
        context.$('app').style.display = '';
        context.$('logout').style.display = '';
        renderWorkspace();
        context.render();
        if (context.activeVenture === 'sunnymead-web') context.loadPricing();
      })
      .catch(function () {
        context.$('appErr').textContent =
          'Could not load your books. Refresh the page and try again.';
      });
  }

  function fillBiz() {
    if (context.D.business) context.fill(context.$('bizForm'), context.D.business);
  }
  return { renderWorkspace, load, fillBiz };
}
