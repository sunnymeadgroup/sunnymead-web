import { createPresentation } from './shared/presentation.js';
import { createBookModel } from './features/books/model.js';
import { createBooksView } from './features/books/view.js';
import { createForms } from './shared/forms.js';
import { createWorkspace } from './features/workspace.js';
import { createAuth } from './features/auth.js';
import { createPricing } from './features/pricing.js';
import { createReminders } from './features/reminders.js';
import { createProjects } from './features/projects.js';
import { createOverview } from './features/overview.js';
import { createLedger } from './features/ledger.js';
import { createApi } from './services/api.js';
const { $, esc, gbp, fmtDate, daysUntil, dueChip, addDaysISO, tile } = createPresentation({
  get TODAY() {
    return TODAY;
  },
});
const { invoicesFor, invPaid, siteName, sumMoney, bookTotals, invoiceUrl } = createBookModel({
  get D() {
    return D;
  },
  get activeVenture() {
    return activeVenture;
  },
});
const { invLink, periodEntries, renderBooks, exportBooks, renderMoney } = createBooksView({
  get invPaid() {
    return invPaid;
  },
  get $() {
    return $;
  },
  get D() {
    return D;
  },
  get bookTotals() {
    return bookTotals;
  },
  get esc() {
    return esc;
  },
  get fmtDate() {
    return fmtDate;
  },
  get gbp() {
    return gbp;
  },
  get siteName() {
    return siteName;
  },
  get TODAY() {
    return TODAY;
  },
  get invoiceUrl() {
    return invoiceUrl;
  },
  get activeVenture() {
    return activeVenture;
  },
  get sumMoney() {
    return sumMoney;
  },
  get downloadFile() {
    return downloadFile;
  },
  get tile() {
    return tile;
  },
});
const { downloadFile, fill, read, saveItem, del } = createForms({
  get api() {
    return api;
  },
  get load() {
    return load;
  },
});
const { renderWorkspace, load, fillBiz } = createWorkspace({
  get $() {
    return $;
  },
  get ventures() {
    return ventures;
  },
  set ventures(value) {
    ventures = value;
  },
  get esc() {
    return esc;
  },
  get activeVenture() {
    return activeVenture;
  },
  set activeVenture(value) {
    activeVenture = value;
  },
  get company() {
    return company;
  },
  set company(value) {
    company = value;
  },
  get D() {
    return D;
  },
  set D(value) {
    D = value;
  },
  get loadVersion() {
    return loadVersion;
  },
  set loadVersion(value) {
    loadVersion = value;
  },
  get api() {
    return api;
  },
  get startGoogleLogin() {
    return startGoogleLogin;
  },
  get render() {
    return render;
  },
  get loadPricing() {
    return loadPricing;
  },
  get fill() {
    return fill;
  },
});
const { startGoogleLogin } = createAuth({
  get googleStarted() {
    return googleStarted;
  },
  set googleStarted(value) {
    googleStarted = value;
  },
  get api() {
    return api;
  },
  get $() {
    return $;
  },
  get load() {
    return load;
  },
});
const { showPricing, pricingPreview, loadPricing } = createPricing({
  get pricingPlans() {
    return pricingPlans;
  },
  get $() {
    return $;
  },
  get gbp() {
    return gbp;
  },
  get pricingVersion() {
    return pricingVersion;
  },
  set pricingVersion(value) {
    pricingVersion = value;
  },
  get api() {
    return api;
  },
  get activeVenture() {
    return activeVenture;
  },
});
const { renewals, renewalRow, editRem } = createReminders({
  get D() {
    return D;
  },
  get addDaysISO() {
    return addDaysISO;
  },
  get gbp() {
    return gbp;
  },
  get esc() {
    return esc;
  },
  get fmtDate() {
    return fmtDate;
  },
  get dueChip() {
    return dueChip;
  },
  get fill() {
    return fill;
  },
  get $() {
    return $;
  },
});
const { invCell, projectSortValue, compareProjects, renderSites, editSite } = createProjects({
  get invoicesFor() {
    return invoicesFor;
  },
  get invLink() {
    return invLink;
  },
  get fmtDate() {
    return fmtDate;
  },
  get projectSort() {
    return projectSort;
  },
  get D() {
    return D;
  },
  get projectCollator() {
    return projectCollator;
  },
  get $() {
    return $;
  },
  get gbp() {
    return gbp;
  },
  get dueChip() {
    return dueChip;
  },
  get esc() {
    return esc;
  },
  get fill() {
    return fill;
  },
});
const { render } = createOverview({
  get D() {
    return D;
  },
  get renewals() {
    return renewals;
  },
  get daysUntil() {
    return daysUntil;
  },
  get periodEntries() {
    return periodEntries;
  },
  get bookTotals() {
    return bookTotals;
  },
  get $() {
    return $;
  },
  get tile() {
    return tile;
  },
  get gbp() {
    return gbp;
  },
  get sumMoney() {
    return sumMoney;
  },
  get renewalRow() {
    return renewalRow;
  },
  get esc() {
    return esc;
  },
  get fmtDate() {
    return fmtDate;
  },
  get siteName() {
    return siteName;
  },
  get renderSites() {
    return renderSites;
  },
  get renderMoney() {
    return renderMoney;
  },
  get fillBiz() {
    return fillBiz;
  },
  get renderBooks() {
    return renderBooks;
  },
});
const { editEntry } = createLedger({
  get D() {
    return D;
  },
  get TODAY() {
    return TODAY;
  },
  get $() {
    return $;
  },
  get esc() {
    return esc;
  },
  get fill() {
    return fill;
  },
});
const { api } = createApi({
  get activeVenture() {
    return activeVenture;
  },
});

var D = { sites: [], ledger: [], reminders: [], invoices: [], audit: [] };
var ventures = [],
  company = {},
  activeVenture = 'sunnymead-web';
try {
  activeVenture = localStorage.getItem('sm-venture') || activeVenture;
} catch (e) {}
var TODAY = new Date().toISOString().slice(0, 10);

$('periodFrom').value = TODAY.slice(0, 4) + '-01-01';
$('periodTo').value = TODAY;
$('periodFrom').onchange = render;
$('periodTo').onchange = render;
$('ledgerSearch').oninput = renderMoney;
$('thisYear').onclick = function () {
  $('periodFrom').value = TODAY.slice(0, 4) + '-01-01';
  $('periodTo').value = TODAY;
  render();
};
$('financialYear').onclick = function () {
  var start = company.yearStart || '01-01',
    year = Number(TODAY.slice(0, 4));
  if (TODAY.slice(5) < start) year--;
  var month = Number(start.slice(0, 2)),
    day = Number(start.slice(3));
  var lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  $('periodFrom').value =
    year + '-' + start.slice(0, 2) + '-' + String(Math.min(day, lastDay)).padStart(2, '0');
  $('periodTo').value = TODAY;
  render();
};
$('ventureSelect').onchange = function () {
  activeVenture = this.value;
  try {
    localStorage.setItem('sm-venture', activeVenture);
  } catch (e) {}
  $('ledgerSearch').value = '';
  load();
};
$('addVenture').onclick = function () {
  $('ventureForm').reset();
  $('ventureErr').textContent = '';
  $('ventureDlg').showModal();
};
$('ventureForm').onsubmit = function (e) {
  e.preventDefault();
  var form = this,
    button = form.querySelector('button:not([type])');
  button.disabled = true;
  api('ventures', read(form))
    .then(function (r) {
      if (r.error) {
        $('ventureErr').textContent = r.error;
        return;
      }
      activeVenture = r.venture.id;
      try {
        localStorage.setItem('sm-venture', activeVenture);
      } catch (e) {}
      $('ventureDlg').close();
      return load();
    })
    .catch(function () {
      $('ventureErr').textContent = 'Could not save. Try again.';
    })
    .finally(function () {
      button.disabled = false;
    });
};
$('saveVentureStatus').onclick = function () {
  api('venture-status', { id: activeVenture, status: $('ventureStatus').value }).then(function (r) {
    if (r.error) return alert(r.error);
    load();
  });
};
$('companySettings').onclick = function () {
  fill($('companyForm'), company);
  $('companyErr').textContent = '';
  $('companyDlg').showModal();
};
$('companyForm').onsubmit = function (e) {
  e.preventDefault();
  api('company-settings', read(this)).then(function (r) {
    if (r.error) {
      $('companyErr').textContent = r.error;
      return;
    }
    $('companyDlg').close();
    load();
  });
};
$('newInvoice').onclick = function () {
  var form = $('invoiceForm');
  form.reset();
  form.elements.date.value = TODAY;
  form.elements.due.value = addDaysISO(TODAY, Number(D.business.payDays || 14));
  $('invoiceErr').textContent = '';
  $('invoiceDlg').showModal();
};
$('invoiceForm').onsubmit = function (e) {
  e.preventDefault();
  var button = this.querySelector('button:not([type])');
  button.disabled = true;
  api('invoice-create', read(this))
    .then(function (r) {
      if (r.error) {
        $('invoiceErr').textContent = r.error;
        return;
      }
      $('invoiceDlg').close();
      load();
    })
    .catch(function () {
      $('invoiceErr').textContent =
        'Could not create invoice. Refresh and check the invoice list before trying again.';
    })
    .finally(function () {
      button.disabled = false;
    });
};
$('reportCsv').onclick = exportBooks;
$('backup').onclick = function () {
  var button = this;
  button.disabled = true;
  api('company-data')
    .then(function (r) {
      if (r.error) return alert(r.error);
      downloadFile(
        'sunnymead-company-backup-' + TODAY + '.json',
        JSON.stringify(r, null, 2),
        'application/json',
      );
    })
    .catch(function () {
      alert('Could not download backup. Try again.');
    })
    .finally(function () {
      button.disabled = false;
    });
};

// ----- login -----
var googleStarted = false;

var loadVersion = 0;

$('loginForm').onsubmit = function (e) {
  e.preventDefault();
};
$('logout').onclick = function () {
  api('logout', {}).then(function () {
    location.reload();
  });
};

// ----- public website prices -----
var pricingPlans = { starter: 'Starter', business: 'Business', plus: 'Business Plus' };
var pricingVersion = 0;
$('pricingInputs').innerHTML = Object.keys(pricingPlans)
  .map(function (id) {
    return (
      '<h2>' +
      pricingPlans[id] +
      '</h2><div class="grid2">' +
      '<div><label for="price-' +
      id +
      '-setup">Setup price (£)</label><input id="price-' +
      id +
      '-setup" type="number" min="0" max="999999.99" step="0.01" required></div>' +
      '<div><label for="price-' +
      id +
      '-monthly">Monthly fee (£)</label><input id="price-' +
      id +
      '-monthly" type="number" min="0" max="999999.99" step="0.01" required></div></div>' +
      '<p class="muted" id="price-' +
      id +
      '-split"></p>'
    );
  })
  .join('');

$('pricingRetry').onclick = loadPricing;
$('pricingForm').oninput = function () {
  pricingPreview();
  $('pricingMsg').textContent = 'Unsaved changes.';
};
$('pricingForm').onsubmit = function (e) {
  e.preventDefault();
  if (activeVenture !== 'sunnymead-web' || $('pricingFields').disabled || !this.reportValidity())
    return;
  var prices = {},
    version = ++pricingVersion;
  Object.keys(pricingPlans).forEach(function (id) {
    prices[id] = {
      setup: Number($('price-' + id + '-setup').value),
      monthly: Number($('price-' + id + '-monthly').value),
    };
  });
  $('pricingFields').disabled = true;
  $('pricingMsg').textContent = 'Saving website prices…';
  api('pricing', { prices: prices })
    .then(function (r) {
      if (r.error || !r.ok || !r.prices) throw new Error(r.error || 'Could not save prices.');
      if (version !== pricingVersion || activeVenture !== 'sunnymead-web') return;
      showPricing(r.prices);
      $('pricingMsg').textContent =
        'Saved. Refresh the main website to see your prices. Updates may take a short while to appear.';
    })
    .catch(function (err) {
      if (version === pricingVersion)
        $('pricingMsg').textContent = err.message || 'Could not save prices. Please try again.';
    })
    .finally(function () {
      if (version === pricingVersion) $('pricingFields').disabled = false;
    });
};

// ----- tabs -----
$('tabs').onclick = function (e) {
  var b = e.target.closest('button');
  if (!b) return;
  document.querySelectorAll('#tabs button').forEach(function (x) {
    x.classList.toggle('on', x === b);
  });
  document.querySelectorAll('[data-view]').forEach(function (v) {
    v.hidden = v.dataset.view !== b.dataset.tab;
  });
  try {
    localStorage.setItem('sm-tab', b.dataset.tab);
  } catch (e) {}
};
try {
  var t = localStorage.getItem('sm-tab');
  if (t) {
    var tb = document.querySelector('#tabs [data-tab="' + t + '"]');
    if (tb) tb.click();
  }
} catch (e) {}

// ----- renewals (domains + reminders) -----

// ----- render -----

var projectSort = { key: 'jobNumber', direction: 'asc' };
var projectSortKeys = [
  'jobNumber',
  'name',
  'status',
  'build',
  'monthly',
  'invoices',
  'domainRenews',
  'online',
];
try {
  var savedProjectSort = JSON.parse(localStorage.getItem('sm-project-sort') || 'null');
  if (
    savedProjectSort &&
    projectSortKeys.includes(savedProjectSort.key) &&
    ['asc', 'desc'].includes(savedProjectSort.direction)
  )
    projectSort = savedProjectSort;
} catch (e) {}
var projectCollator = new Intl.Collator('en-GB', { numeric: true, sensitivity: 'base' });

$('projectsTable').querySelector('thead').onclick = function (event) {
  var button = event.target.closest('[data-project-sort]');
  if (!button) return;
  var key = button.dataset.projectSort;
  projectSort = {
    key: key,
    direction: projectSort.key === key && projectSort.direction === 'asc' ? 'desc' : 'asc',
  };
  try {
    localStorage.setItem('sm-project-sort', JSON.stringify(projectSort));
  } catch (e) {}
  renderSites();
};

$('taxYear').onchange = renderMoney;
$('ledgerFilter').onchange = renderMoney;

// ----- forms -----

document.querySelectorAll('[data-close]').forEach(function (b) {
  b.onclick = function () {
    b.closest('dialog').close();
  };
});

$('addSite').onclick = function () {
  editSite(null);
};
$('siteForm').onsubmit = function (e) {
  e.preventDefault();
  saveItem('sites', this, $('siteDlg'));
};
$('siteDelete').onclick = function () {
  del('sites', $('siteForm').elements.id.value, $('siteDlg'));
};

$('entryForm').elements.type.onchange = function () {
  $('paidWrap').style.display = '';
};
$('addEntry').onclick = function () {
  editEntry(null);
};
$('entryForm').onsubmit = function (e) {
  e.preventDefault();
  saveItem('ledger', this, $('entryDlg'));
};
$('entryDelete').onclick = function () {
  del('ledger', $('entryForm').elements.id.value, $('entryDlg'));
};

$('addReminder').onclick = function () {
  editRem(null);
};
$('remForm').onsubmit = function (e) {
  e.preventDefault();
  saveItem('reminders', this, $('remDlg'));
};
$('remDelete').onclick = function () {
  del('reminders', $('remForm').elements.id.value, $('remDlg'));
};

// ----- actions anywhere on the page -----
document.addEventListener('click', function (e) {
  var undo = e.target.closest('[data-undo-invoice]');
  if (undo) {
    var invoice = D.invoices.find(function (i) {
      return i.id === undo.dataset.undoInvoice;
    });
    if (!invoice || activeVenture === 'company') return;
    if (
      !confirm(
        'Undo invoice ' +
          invoice.number +
          ' (' +
          gbp(invoice.total) +
          ')? This removes the invoice and its linked unpaid income entry. Its removal stays in Record history.',
      )
    )
      return;
    undo.disabled = true;
    api('invoice-delete', { id: invoice.id })
      .then(function (r) {
        if (r.error) {
          alert(r.error);
          return;
        }
        return load();
      })
      .catch(function () {
        alert('Could not undo the invoice. Refresh the page and try again.');
      })
      .finally(function () {
        undo.disabled = false;
      });
    return;
  }
  var inv = e.target.closest('[data-invoice]');
  if (inv) {
    var site = D.sites.find(function (x) {
      return x.id === inv.dataset.site;
    });
    var label =
      inv.dataset.invoice === 'build'
        ? 'the build invoice (' + gbp(site.build) + ')'
        : 'an invoice for the next 3 months (' + gbp(site.monthly * 3) + ')';
    if (!confirm('Create ' + label + ' for ' + site.name + '?')) return;
    var w = window.open('', '_blank');
    api('invoice', { site: site.id, kind: inv.dataset.invoice }).then(function (r) {
      if (r.error) {
        if (w) w.close();
        alert(r.error);
        return;
      }
      if (w)
        w.location =
          '/admin/invoice.html?id=' + r.id + '&venture=' + encodeURIComponent(activeVenture);
      load();
    });
    return;
  }
  var t = e.target.closest(
    '[data-edit-site],[data-edit-entry],[data-edit-rem],[data-done],[data-paid],[data-check]',
  );
  if (!t) return;
  if (t.dataset.editSite) editSite(t.dataset.editSite);
  if (t.dataset.editEntry) editEntry(t.dataset.editEntry);
  if (t.dataset.editRem) editRem(t.dataset.editRem);
  if (t.dataset.done) api('reminder-done', { id: t.dataset.done }).then(load);
  if (t.dataset.paid) {
    var x = D.ledger.find(function (y) {
      return y.id === t.dataset.paid;
    });
    x.paid = true;
    x.paidDate = TODAY;
    api('save', { collection: 'ledger', item: x }).then(function (r) {
      if (r.error) return alert(r.error);
      load();
    });
  }
  if (t.dataset.check) {
    t.disabled = true;
    t.textContent = 'Checking';
    api('check', { id: t.dataset.check }).then(load);
  }
});
$('checkAll').onclick = function () {
  var b = this;
  b.disabled = true;
  b.textContent = 'Checking';
  var ids = D.sites
    .filter(function (s) {
      return s.url && s.status !== 'ended';
    })
    .map(function (s) {
      return s.id;
    });
  ids
    .reduce(function (p, id) {
      return p.then(function () {
        return api('check', { id: id });
      });
    }, Promise.resolve())
    .then(load)
    .then(function () {
      b.disabled = false;
      b.textContent = 'Check all sites';
    });
};
$('csv').onclick = exportBooks;

$('bizForm').onsubmit = function (e) {
  e.preventDefault();
  api('business', read(this)).then(function (r) {
    $('bizMsg').style.color = r.error ? '' : 'var(--good)';
    $('bizMsg').textContent = r.error || 'Saved.';
    load();
  });
};

load();
