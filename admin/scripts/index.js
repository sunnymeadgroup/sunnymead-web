
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var D = { sites: [], ledger: [], reminders: [], invoices: [], audit: [] };
  var ventures = [], company = {}, activeVenture = 'sunnymead-web';
  try { activeVenture = localStorage.getItem('sm-venture') || activeVenture; } catch (e) {}
  var TODAY = new Date().toISOString().slice(0, 10);

  function api(path, body) {
    return fetch('/api/' + path + '?venture=' + encodeURIComponent(activeVenture === 'company' ? 'sunnymead-web' : activeVenture), body === undefined ? { credentials: 'same-origin' } : { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { j._status = r.status; return j; }); });
  }
  var gbp = function (n) { return '£' + Number(n || 0).toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
  var fmtDate = function (d) { return d ? new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
  var daysUntil = function (d) { return Math.round((new Date(d + 'T12:00:00') - new Date(TODAY + 'T12:00:00')) / 86400000); };
  function dueChip(d) {
    var n = daysUntil(d);
    if (n < 0) return '<span class="chip bad">' + (-n) + ' day' + (n === -1 ? '' : 's') + ' overdue</span>';
    if (n === 0) return '<span class="chip bad">Today</span>';
    if (n <= 30) return '<span class="chip warn">In ' + n + ' day' + (n === 1 ? '' : 's') + '</span>';
    return '<span class="chip good">In ' + n + ' days</span>';
  }
  function addDaysISO(d, n) { var x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
  function invoicesFor(id) { return (D.invoices || []).filter(function (i) { return i.site === id; }); }
  function invPaid(inv) { var l = D.ledger.find(function (x) { return x.id === inv.ledgerId; }); return l ? l.paid : false; }
  function invLink(inv) { return '<a href="/admin/invoice.html?id=' + inv.id + '" target="_blank">' + inv.number + '</a> <span class="chip ' + (invPaid(inv) ? 'good">Paid' : 'warn">Owed') + '</span>'; }
  function siteName(id) { var s = D.sites.find(function (x) { return x.id === id; }); return s ? s.name : ''; }

  function sumMoney(rows) { return rows.reduce(function (sum, r) { return sum + Math.round(Number(r.amount || 0) * 100); }, 0) / 100; }
  function periodEntries() {
    var from = $('periodFrom').value, to = $('periodTo').value;
    if (from && to && from > to) { $('appErr').textContent = 'The start date must come before the end date.'; return []; }
    $('appErr').textContent = '';
    return D.ledger.filter(function (r) { return (!from || r.date >= from) && (!to || r.date <= to); });
  }
  function bookTotals(rows) {
    var trading = rows.filter(function (r) { return !r.treatment || r.treatment === 'trading'; });
    var income = trading.filter(function (r) { return r.type === 'in'; }), expenses = trading.filter(function (r) { return r.type === 'out'; });
    return { sales: sumMoney(income), costs: sumMoney(expenses), received: sumMoney(income.filter(function (r) { return r.paid; })), spent: sumMoney(expenses.filter(function (r) { return r.paid; })) };
  }
  function renderWorkspace() {
    $('loginErr').textContent = '';
    $('ventureSelect').innerHTML = '<option value="company">All trading names · company view</option>' + ventures.map(function (v) { return '<option value="' + esc(v.id) + '">' + esc(v.name) + (v.status === 'planned' ? ' · Planned' : '') + '</option>'; }).join('');
    $('ventureSelect').value = activeVenture;
    $('ventureHeading').textContent = activeVenture === 'company' ? company.name : D.venture.name;
    $('murvsWebsite').hidden = activeVenture === 'company' || !/^murv[’']?s\s+bar$/i.test(D.venture.name.trim());
    $('ventureSubtitle').textContent = activeVenture === 'company' ? 'Combined bookkeeping across all trading names' : 'A trading name of ' + company.name + (D.venture.status === 'planned' ? ' · Planned venture' : '');
    var web = activeVenture !== 'company' && D.venture.kind === 'web';
    document.querySelector('[data-tab="sites"]').hidden = !web;
    document.querySelector('[data-tab="settings"]').hidden = activeVenture === 'company';
    document.querySelector('[data-tab="pricing"]').hidden = activeVenture !== 'sunnymead-web';
    $('addEntry').hidden = activeVenture === 'company';
    $('newInvoice').hidden = activeVenture === 'company';
    $('ventureStatus').value = D.venture.status || 'active';
    $('addReminder').hidden = activeVenture === 'company';
    var tab = document.querySelector('#tabs .on');
    if (tab && tab.hidden) document.querySelector('[data-tab="overview"]').click();
  }
  function invoiceUrl(inv) { return '/admin/invoice.html?id=' + encodeURIComponent(inv.id) + '&venture=' + encodeURIComponent(inv._venture || activeVenture); }
  function renderBooks() {
    var rows = periodEntries(), t = bookTotals(rows);
    $('recentEntries').innerHTML = rows.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 6).map(function (r) { return '<div class="row"><div class="main"><b>' + esc(r.description || r.category) + '</b><small>' + fmtDate(r.date) + ' · ' + esc(r._ventureName || D.venture.name) + '</small></div><b class="' + r.type + '">' + (r.type === 'out' ? '−' : '') + gbp(r.amount) + '</b></div>'; }).join('') || '<p class="empty">Start by adding an income or expense transaction.</p>';
    var invoices = (D.invoices || []).filter(function (inv) { return (!$('periodFrom').value || inv.date >= $('periodFrom').value) && (!$('periodTo').value || inv.date <= $('periodTo').value); });
    $('invoiceList').innerHTML = invoices.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).map(function (inv) {
      var paid = invPaid(inv), customer = inv.customer || siteName(inv.site), overdue = !paid && inv.due < TODAY;
      return '<tr><td><a href="' + invoiceUrl(inv) + '" target="_blank" rel="noopener">' + esc(inv.number) + '</a><small class="paidline">' + esc(inv._ventureName || D.venture.name) + '</small></td><td>' + esc(customer) + '</td><td>' + fmtDate(inv.date) + '</td><td>' + fmtDate(inv.due) + '</td><td class="num">' + gbp(inv.total) + '</td><td><span class="chip ' + (paid ? 'good' : overdue ? 'bad' : 'warn') + '">' + (paid ? 'Paid' : overdue ? 'Overdue' : 'Unpaid') + '</span></td><td>' + (!paid && activeVenture !== 'company' ? '<button class="link" data-paid="' + esc(inv.ledgerId) + '">Mark paid</button> <button class="link" style="margin-left:12px;color:var(--bad)" data-undo-invoice="' + esc(inv.id) + '">Undo invoice</button>' : '') + '</td></tr>';
    }).join('') || '<tr><td colspan="7" class="empty">No invoices in this period.</td></tr>';
    var report = [
      ['Trading income recorded (gross)', t.sales], ['Trading expenses recorded (gross)', t.costs],
      ['Recorded trading surplus (before adjustments)', Math.round((t.sales - t.costs) * 100) / 100],
      ['Trading income received', t.received], ['Trading expenses paid', t.spent],
      ['Trading cash surplus', Math.round((t.received - t.spent) * 100) / 100]
    ];
    ['asset', 'finance', 'transfer'].forEach(function (kind) {
      var items = rows.filter(function (r) { return r.treatment === kind; });
      report.push([({ asset: 'Asset movements', finance: 'Capital / loan / owner funds', transfer: 'Internal transfers' })[kind] + ' · money in', sumMoney(items.filter(function (r) { return r.type === 'in'; }))]);
      report.push([({ asset: 'Asset movements', finance: 'Capital / loan / owner funds', transfer: 'Internal transfers' })[kind] + ' · money out', sumMoney(items.filter(function (r) { return r.type === 'out'; }))]);
    });
    var vatIn = rows.filter(function (r) { return r.type === 'in'; }).reduce(function (sum, r) { return sum + Math.round((r.vat || 0) * 100); }, 0) / 100;
    var vatOut = rows.filter(function (r) { return r.type === 'out'; }).reduce(function (sum, r) { return sum + Math.round((r.vat || 0) * 100); }, 0) / 100;
    report.push(['VAT entered on money in', vatIn], ['VAT entered on money out', vatOut]);
    $('reportSummary').innerHTML = '<h2>Period summary</h2>' + report.map(function (line) { return '<div class="report-line"><span>' + esc(line[0]) + '</span><b>' + gbp(line[1]) + '</b></div>'; }).join('') + '<p class="muted" style="margin-top:16px">These are bookkeeping totals, not statutory accounts or a tax return. VAT amounts are entered manually; reports include gross amounts and do not calculate VAT payable.</p>';
    $('auditList').innerHTML = (D.audit || []).slice().sort(function (a, b) { return b.at.localeCompare(a.at); }).slice(0, 20).map(function (event) { return '<div class="row"><div class="main"><b>' + esc((event.changes || []).map(function (change) { return change.collection + (change.id ? ' ' + change.id : ''); }).join(', ')) + '</b><small>' + esc(new Date(event.at).toLocaleString('en-GB')) + ' · ' + esc(event.actor) + (event._ventureName ? ' · ' + esc(event._ventureName) : '') + '</small></div></div>'; }).join('') || '<p class="empty">No changes recorded yet.</p>';
    if (activeVenture === 'company') {
      document.querySelectorAll('[data-edit-site],[data-edit-rem],[data-done],[data-paid],[data-invoice]').forEach(function (button) { button.hidden = true; });
    }
  }
  function downloadFile(name, content, type) {
    var url = URL.createObjectURL(new Blob([content], { type: type })), link = document.createElement('a');
    link.href = url; link.download = name; link.click(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  function exportBooks() {
    var quote = function (value) { return '"' + String(value == null ? '' : value).replace(/"/g, '""') + '"'; };
    var headers = ['Trading name','Date','Money direction','Treatment','Category','Customer / supplier','Description','Gross GBP','VAT entered GBP','Net GBP','Paid','Payment date','Due date','Account','Statement matched','Reference','Receipt / document'];
    var lines = periodEntries().slice().sort(function (a,b) { return a.date.localeCompare(b.date); }).map(function (r) {
      return [r._ventureName || D.venture.name,r.date,r.type === 'in' ? 'In' : 'Out',r.treatment || 'trading',r.category,r.counterparty,r.description,Number(r.amount).toFixed(2),Number(r.vat || 0).toFixed(2),((Math.round(r.amount * 100) - Math.round((r.vat || 0) * 100)) / 100).toFixed(2),r.paid ? 'Yes' : 'No',r.paidDate,r.due,r.account,r.reconciled ? 'Yes' : 'No',r.ref,r.receipt].map(function (v) { var text = String(v == null ? '' : v); return quote(/^[=+@-]/.test(text) ? "'" + text : text); }).join(',');
    });
    downloadFile('sunnymead-books-' + activeVenture + '-' + $('periodFrom').value + '-to-' + $('periodTo').value + '.csv', '\uFEFF' + [headers.map(quote).join(',')].concat(lines).join('\r\n'), 'text/csv;charset=utf-8');
  }
  $('periodFrom').value = TODAY.slice(0,4) + '-01-01'; $('periodTo').value = TODAY;
  $('periodFrom').onchange = render; $('periodTo').onchange = render; $('ledgerSearch').oninput = renderMoney;
  $('thisYear').onclick = function () { $('periodFrom').value = TODAY.slice(0,4) + '-01-01'; $('periodTo').value = TODAY; render(); };
  $('financialYear').onclick = function () {
    var start = company.yearStart || '01-01', year = Number(TODAY.slice(0,4));
    if (TODAY.slice(5) < start) year--;
    var month = Number(start.slice(0,2)), day = Number(start.slice(3));
    var lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    $('periodFrom').value = year + '-' + start.slice(0,2) + '-' + String(Math.min(day, lastDay)).padStart(2, '0');
    $('periodTo').value = TODAY; render();
  };
  $('ventureSelect').onchange = function () { activeVenture = this.value; try { localStorage.setItem('sm-venture', activeVenture); } catch(e) {} $('ledgerSearch').value = ''; load(); };
  $('addVenture').onclick = function () { $('ventureForm').reset(); $('ventureErr').textContent = ''; $('ventureDlg').showModal(); };
  $('ventureForm').onsubmit = function (e) { e.preventDefault(); var form = this, button = form.querySelector('button:not([type])'); button.disabled = true; api('ventures', read(form)).then(function (r) { if (r.error) { $('ventureErr').textContent = r.error; return; } activeVenture = r.venture.id; try { localStorage.setItem('sm-venture', activeVenture); } catch(e) {} $('ventureDlg').close(); return load(); }).catch(function () { $('ventureErr').textContent = 'Could not save. Try again.'; }).finally(function () { button.disabled = false; }); };
  $('saveVentureStatus').onclick = function () { api('venture-status', { id: activeVenture, status: $('ventureStatus').value }).then(function (r) { if (r.error) return alert(r.error); load(); }); };
  $('companySettings').onclick = function () { fill($('companyForm'), company); $('companyErr').textContent = ''; $('companyDlg').showModal(); };
  $('companyForm').onsubmit = function (e) { e.preventDefault(); api('company-settings', read(this)).then(function (r) { if (r.error) { $('companyErr').textContent = r.error; return; } $('companyDlg').close(); load(); }); };
  $('newInvoice').onclick = function () { var form = $('invoiceForm'); form.reset(); form.elements.date.value = TODAY; form.elements.due.value = addDaysISO(TODAY, Number(D.business.payDays || 14)); $('invoiceErr').textContent = ''; $('invoiceDlg').showModal(); };
  $('invoiceForm').onsubmit = function (e) { e.preventDefault(); var button = this.querySelector('button:not([type])'); button.disabled = true; api('invoice-create', read(this)).then(function (r) { if (r.error) { $('invoiceErr').textContent = r.error; return; } $('invoiceDlg').close(); load(); }).catch(function () { $('invoiceErr').textContent = 'Could not create invoice. Refresh and check the invoice list before trying again.'; }).finally(function () { button.disabled = false; }); };
  $('reportCsv').onclick = exportBooks;
  $('backup').onclick = function () { var button = this; button.disabled = true; api('company-data').then(function (r) { if (r.error) return alert(r.error); downloadFile('sunnymead-company-backup-' + TODAY + '.json', JSON.stringify(r, null, 2), 'application/json'); }).catch(function () { alert('Could not download backup. Try again.'); }).finally(function () { button.disabled = false; }); };


  // ----- login -----
  var googleStarted = false;
  function startGoogleLogin() {
    if (googleStarted) return;
    googleStarted = true;
    api('auth-config').then(function (config) {
      if (!config.googleEnabled) { $('loginErr').textContent = 'Google sign-in is not configured. Check the Google settings in Cloudflare.'; return; }
      var script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = function () {
        if (!window.google || !google.accounts) return;
        google.accounts.id.initialize({
          client_id: config.clientId,
          nonce: config.nonce,
          auto_select: false,
          callback: function (response) {
            $('loginErr').textContent = '';
            api('google-login', { credential: response.credential }).then(function (r) {
              if (r.error) {
                $('loginErr').textContent = r.error;
                googleStarted = false;
                startGoogleLogin();
              } else {
                google.accounts.id.disableAutoSelect();
                load();
              }
            }).catch(function () { $('loginErr').textContent = 'Could not sign in. Refresh the page and try again.'; });
          }
        });
        $('googleLogin').hidden = false;
        $('googleButton').textContent = '';
        google.accounts.id.renderButton($('googleButton'), { type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular' });
      };
      script.onerror = function () { $('loginErr').textContent = 'Google sign-in could not load. Refresh the page and try again.'; };
      document.head.appendChild(script);
    }).catch(function () { googleStarted = false; });
  }
  var loadVersion = 0;
  function load() {
    var version = ++loadVersion;
    return api('ventures').then(function (registry) {
      if (registry._status === 401) return registry;
      if (registry.error) return registry;
      ventures = registry.ventures; company = registry.company;
      if (activeVenture !== 'company' && !ventures.some(function (v) { return v.id === activeVenture; })) activeVenture = 'sunnymead-web';
      return api(activeVenture === 'company' ? 'company-data' : 'data');
    }).then(function (r) {
      if (version !== loadVersion) return;
      if (r.books) {
        var combined = { sites: [], ledger: [], reminders: [], invoices: [], audit: [], business: {}, company: r.company, venture: { name: r.company.name, kind: 'company' } };
        r.books.forEach(function (book) {
          ['sites', 'ledger', 'reminders', 'invoices', 'audit'].forEach(function (key) {
            (book.data[key] || []).forEach(function (row) { combined[key].push(Object.assign({}, row, { _venture: book.venture.id, _ventureName: book.venture.name })); });
          });
        });
        r = combined;
      }
      if (r._status === 401) { $('loginForm').style.display = ''; $('app').style.display = 'none'; $('logout').style.display = 'none'; startGoogleLogin(); return; }
      if (r.error) { $('loginForm').style.display = ''; $('loginErr').textContent = r.error; return; }
      D = r; $('loginForm').style.display = 'none'; $('app').style.display = ''; $('logout').style.display = '';
      renderWorkspace(); render();
      if (activeVenture === 'sunnymead-web') loadPricing();
    }).catch(function () { $('appErr').textContent = 'Could not load your books. Refresh the page and try again.'; });
  }
  $('loginForm').onsubmit = function (e) { e.preventDefault(); };
  $('logout').onclick = function () { api('logout', {}).then(function () { location.reload(); }); };

  // ----- public website prices -----
  var pricingPlans = { starter: 'Starter', business: 'Business', plus: 'Business Plus' };
  var pricingVersion = 0;
  $('pricingInputs').innerHTML = Object.keys(pricingPlans).map(function (id) {
    return '<h2>' + pricingPlans[id] + '</h2><div class="grid2">' +
      '<div><label for="price-' + id + '-setup">Setup price (£)</label><input id="price-' + id + '-setup" type="number" min="0" max="999999.99" step="0.01" required></div>' +
      '<div><label for="price-' + id + '-monthly">Monthly fee (£)</label><input id="price-' + id + '-monthly" type="number" min="0" max="999999.99" step="0.01" required></div></div>' +
      '<p class="muted" id="price-' + id + '-split"></p>';
  }).join('');
  function showPricing(prices) {
    Object.keys(pricingPlans).forEach(function (id) {
      ['setup', 'monthly'].forEach(function (field) { $('price-' + id + '-' + field).value = prices[id][field]; });
    });
    pricingPreview();
  }
  function pricingPreview() {
    Object.keys(pricingPlans).forEach(function (id) {
      var input = $('price-' + id + '-setup'), pennies = Math.round(Number(input.value) * 100);
      var first = Math.floor(pennies / 2);
      $('price-' + id + '-split').textContent = input.value !== '' && input.validity.valid ? gbp(first / 100) + ' to start, ' + gbp((pennies - first) / 100) + " when you're happy." : '';
    });
  }
  function loadPricing() {
    var version = ++pricingVersion;
    $('pricingFields').disabled = true; $('pricingRetry').hidden = true;
    $('pricingMsg').textContent = 'Loading website prices…';
    return api('pricing').then(function (r) {
      if (version !== pricingVersion || activeVenture !== 'sunnymead-web') return;
      if (r.error || !r.prices) throw new Error(r.error || 'Could not load website prices.');
      showPricing(r.prices); $('pricingFields').disabled = false;
      $('pricingMsg').textContent = '';
    }).catch(function (err) {
      if (version !== pricingVersion || activeVenture !== 'sunnymead-web') return;
      $('pricingMsg').textContent = err.message || 'Could not load prices. Please retry.';
      $('pricingRetry').hidden = false;
    });
  }
  $('pricingRetry').onclick = loadPricing;
  $('pricingForm').oninput = function () { pricingPreview(); $('pricingMsg').textContent = 'Unsaved changes.'; };
  $('pricingForm').onsubmit = function (e) {
    e.preventDefault();
    if (activeVenture !== 'sunnymead-web' || $('pricingFields').disabled || !this.reportValidity()) return;
    var prices = {}, version = ++pricingVersion;
    Object.keys(pricingPlans).forEach(function (id) {
      prices[id] = { setup: Number($('price-' + id + '-setup').value), monthly: Number($('price-' + id + '-monthly').value) };
    });
    $('pricingFields').disabled = true; $('pricingMsg').textContent = 'Saving website prices…';
    api('pricing', { prices: prices }).then(function (r) {
      if (r.error || !r.ok || !r.prices) throw new Error(r.error || 'Could not save prices.');
      if (version !== pricingVersion || activeVenture !== 'sunnymead-web') return;
      showPricing(r.prices);
      $('pricingMsg').textContent = 'Saved. Refresh the main website to see your prices. Updates may take a short while to appear.';
    }).catch(function (err) {
      if (version === pricingVersion) $('pricingMsg').textContent = err.message || 'Could not save prices. Please try again.';
    }).finally(function () { if (version === pricingVersion) $('pricingFields').disabled = false; });
  };

  // ----- tabs -----
  $('tabs').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    document.querySelectorAll('#tabs button').forEach(function (x) { x.classList.toggle('on', x === b); });
    document.querySelectorAll('[data-view]').forEach(function (v) { v.hidden = v.dataset.view !== b.dataset.tab; });
    try { localStorage.setItem('sm-tab', b.dataset.tab); } catch (e) {}
  };
  try { var t = localStorage.getItem('sm-tab'); if (t) { var tb = document.querySelector('#tabs [data-tab="' + t + '"]'); if (tb) tb.click(); } } catch (e) {}

  // ----- renewals (domains + reminders) -----
  function renewals() {
    var list = [];
    D.sites.forEach(function (s) { if (s.domainRenews && s.status !== 'ended') list.push({ kind: 'domain', due: s.domainRenews, title: (s.domain || s.name) + ' domain renewal', sub: s.name + (s.registrar ? ', ' + s.registrar : ''), site: s.id }); });
    // Subscription renewals: the day after the last invoiced 3 months ends
    D.sites.forEach(function (s) {
      if (s.status === 'ended' || !(s.monthly > 0)) return;
      var subs = (D.invoices || []).filter(function (i) { return i.site === s.id && i.kind === 'sub'; }).sort(function (a, b) { return b.periodTo.localeCompare(a.periodTo); });
      if (!subs.length) return;
      var next = addDaysISO(subs[0].periodTo, 1);
      list.push({ kind: 'sub', due: next, title: s.name + ' subscription renewal', sub: 'Next 3 months, ' + gbp(s.monthly * 3) + '. Send the invoice a month before.', site: s.id });
    });
    D.reminders.forEach(function (r) { if (r.due) list.push({ kind: 'reminder', due: r.due, title: r.title, sub: (r.repeat !== 'none' ? 'Repeats ' + (r.repeat === 'monthly' ? 'monthly' : 'yearly') : 'One off') + (r.notes ? '. ' + r.notes : ''), id: r.id }); });
    return list.sort(function (a, b) { return a.due.localeCompare(b.due); });
  }
  function renewalRow(r) {
    var acts = r.kind === 'sub' ? '<button class="btn small" data-invoice="sub" data-site="' + r.site + '">Create invoice</button>' :
      r.kind === 'domain' ? '<button class="link" data-edit-site="' + r.site + '">Edit</button>' : '<button class="btn small ghost" data-done="' + r.id + '">Done</button> <button class="link" data-edit-rem="' + r.id + '">Edit</button>';
    return '<div class="row"><div class="main"><b>' + esc(r.title) + '</b><small>' + fmtDate(r.due) + ' &middot; ' + esc(r.sub) + '</small></div><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:flex-end">' + dueChip(r.due) + acts + '</div></div>';
  }

  // ----- render -----
  function render() {
    var clients = D.sites.filter(function (s) { return !s.own; });
    var live = clients.filter(function (s) { return s.status === 'live'; });
    var mrr = live.reduce(function (a, s) { return a + (s.monthly || 0); }, 0);
    var owed = D.ledger.filter(function (x) { return x.type === 'in' && !x.paid; });
    var owedTotal = owed.reduce(function (a, x) { return a + x.amount; }, 0);
    var rn = renewals(), soon = rn.filter(function (r) { return daysUntil(r.due) <= 31; });
    var unpaidBuilds = clients.filter(function (s) { return s.build > 0 && s.status !== 'ended' && (!s.depositPaid || !s.balancePaid); });

    var period = periodEntries(), totals = bookTotals(period);
    $('tiles').innerHTML = tile('Income received', gbp(totals.received), 'Trading income · selected dates') +
      tile('Expenses paid', gbp(totals.spent), 'Trading expenses · selected dates') +
      tile('Trading cash surplus', gbp(totals.received - totals.spent), 'Before tax, assets and financing') +
      tile('Customers owe', gbp(sumMoney(D.ledger.filter(function (x) { return x.type === 'in' && !x.paid; }))), 'All unpaid income') +
      tile('Bills to pay', gbp(sumMoney(D.ledger.filter(function (x) { return x.type === 'out' && !x.paid; }))), 'All unpaid expenses') +
      tile('Not matched', D.ledger.filter(function (x) { return x.paid && !x.reconciled; }).length, 'Paid entries to match to statements');

    $('ovRenewals').innerHTML = soon.length ? soon.map(renewalRow).join('') : '<p class="empty">Nothing due in the next month.</p>';
    $('ovOwed').innerHTML = (owed.length || unpaidBuilds.length)
      ? owed.map(function (x) { return '<div class="row"><div class="main"><b>' + esc(x.description || x.category) + '</b><small>' + fmtDate(x.date) + (x.site ? ' &middot; ' + esc(siteName(x.site)) : '') + '</small></div><div style="display:flex;gap:10px;align-items:center"><b>' + gbp(x.amount) + '</b><button class="btn small ghost" data-paid="' + x.id + '">Mark paid</button></div></div>'; }).join('') +
        unpaidBuilds.map(function (s) { var left = (s.depositPaid ? 0 : s.build / 2) + (s.balancePaid ? 0 : s.build / 2); return '<div class="row"><div class="main"><b>' + esc(s.name) + ' build</b><small>' + (s.depositPaid ? 'Deposit paid, balance to come' : 'Deposit and balance to come') + (s.status === 'demo' ? ' (still a demo)' : '') + '</small></div><div style="display:flex;gap:10px;align-items:center"><b>' + gbp(left) + '</b><button class="link" data-edit-site="' + s.id + '">Edit</button></div></div>'; }).join('')
      : '<p class="empty">Nobody owes you anything.</p>';

    renderSites(); renderMoney(); fillBiz(); renderBooks();
    $('renewList').innerHTML = rn.length ? rn.map(renewalRow).join('') : '<p class="empty">No renewals yet. Add domain renewal dates to your websites, or add a reminder.</p>';
  }
  function tile(label, value, sub) { return '<div class="tile"><span>' + label + '</span><b>' + value + '</b><small>' + esc(sub) + '</small></div>'; }

  function invCell(s) {
    if (s.own) return '';
    var inv = invoicesFor(s.id), build = inv.find(function (i) { return i.kind === 'build'; });
    var subs = inv.filter(function (i) { return i.kind === 'sub'; }).sort(function (a, b) { return a.periodFrom.localeCompare(b.periodFrom); });
    var out = '<div class="inv">';
    out += build ? '<span>Build: ' + invLink(build) + '</span>' : (s.build > 0 ? '<button class="btn small" data-invoice="build" data-site="' + s.id + '">Invoice 1: Build</button>' : '');
    if (subs.length) {
      var last = subs[subs.length - 1];
      out += '<span>Care: ' + invLink(last) + '</span><small class="muted">Covered to ' + fmtDate(last.periodTo) + (subs.length > 1 ? ', ' + subs.length + ' invoices' : '') + '</small>';
    } else if (s.monthly > 0) {
      out += '<button class="btn small ghost" data-invoice="sub" data-site="' + s.id + '">Invoice 2: First 3 months</button>';
    }
    return out + '</div>';
  }

  var projectSort = { key: 'jobNumber', direction: 'asc' };
  var projectSortKeys = ['jobNumber', 'name', 'status', 'build', 'monthly', 'invoices', 'domainRenews', 'online'];
  try {
    var savedProjectSort = JSON.parse(localStorage.getItem('sm-project-sort') || 'null');
    if (savedProjectSort && projectSortKeys.includes(savedProjectSort.key) && ['asc', 'desc'].includes(savedProjectSort.direction)) projectSort = savedProjectSort;
  } catch (e) {}
  var projectCollator = new Intl.Collator('en-GB', { numeric: true, sensitivity: 'base' });
  function projectSortValue(site) {
    if (projectSort.key === 'invoices') return (D.invoices || []).filter(function (inv) { return inv.site === site.id; }).length;
    if (projectSort.key === 'online') return site.lastCheck ? (site.lastCheck.ok ? 1 : 0) : null;
    if (['build', 'monthly'].includes(projectSort.key)) return site.own ? null : Number(site[projectSort.key] || 0);
    return site[projectSort.key] == null || site[projectSort.key] === '' ? null : site[projectSort.key];
  }
  function compareProjects(a, b) {
    var av = projectSortValue(a), bv = projectSortValue(b);
    // Keep missing prices, renewal dates and uptime checks last in both directions.
    if (av === null && bv !== null) return 1;
    if (bv === null && av !== null) return -1;
    var result = av === null ? 0 : typeof av === 'number' && typeof bv === 'number' ? av - bv : projectCollator.compare(String(av), String(bv));
    return result ? result * (projectSort.direction === 'asc' ? 1 : -1) : (a.jobNumber || 0) - (b.jobNumber || 0);
  }
  $('projectsTable').querySelector('thead').onclick = function (event) {
    var button = event.target.closest('[data-project-sort]');
    if (!button) return;
    var key = button.dataset.projectSort;
    projectSort = { key: key, direction: projectSort.key === key && projectSort.direction === 'asc' ? 'desc' : 'asc' };
    try { localStorage.setItem('sm-project-sort', JSON.stringify(projectSort)); } catch (e) {}
    renderSites();
  };
  function renderSites() {
    $('projectsTable').querySelectorAll('[data-project-sort]').forEach(function (button) {
      var active = button.dataset.projectSort === projectSort.key;
      button.closest('th').setAttribute('aria-sort', active ? (projectSort.direction === 'asc' ? 'ascending' : 'descending') : 'none');
      button.querySelector('span').textContent = active ? (projectSort.direction === 'asc' ? '↑' : '↓') : '↕';
    });
    var list = D.sites.slice().sort(compareProjects);
    $('siteList').innerHTML = list.map(function (s) {
      var c = s.lastCheck;
      var online = c ? (c.ok ? '<span class="chip good">Up</span>' : '<span class="chip bad">Down' + (c.status ? ' (' + c.status + ')' : '') + '</span>') +
        '<span class="paidline">' + new Date(c.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '</span>' : '<span class="muted" style="font-size:.85rem">Not checked</span>';
      var build = s.own ? '<span class="muted">Our own site</span>' :
        gbp(s.build) + '<span class="paidline">' + (s.depositPaid && s.balancePaid ? 'Paid in full' : s.depositPaid ? 'Deposit paid, balance due' : 'Deposit due') + '</span>';
      var renew = s.domainRenews ? fmtDate(s.domainRenews) + '<span class="paidline">' + dueChip(s.domainRenews) + '</span>' : (s.domain ? '<span class="muted" style="font-size:.85rem">Add date</span>' : '<span class="muted">None</span>');
      return '<tr>' +
        '<td data-label="Job number"><b>' + esc('JOB-' + String(s.jobNumber || '').padStart(4, '0')) + '</b><small class="paidline">' + (s.createdAt ? 'Created ' + fmtDate(s.createdAt.slice(0, 10)) : 'Date not recorded') + '</small></td>' +
        '<td class="pname" data-label="Project"><b>' + esc(s.name) + '</b><small>' + esc(s.own ? 'Sunnymead' : s.client) + '</small>' +
          (s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.url.replace(/^https?:\/\//, '').replace(/\/$/, '')) + '</a>' : '') + '</td>' +
        '<td data-label="Status"><span class="chip ' + s.status + '">' + s.status[0].toUpperCase() + s.status.slice(1) + '</span>' + (s.liveSince ? '<span class="paidline">since ' + fmtDate(s.liveSince) + '</span>' : '') + '</td>' +
        '<td data-label="Build">' + build + '</td>' +
        '<td class="num" data-label="Monthly">' + (s.own ? '' : gbp(s.monthly)) + '</td>' +
        '<td data-label="Invoices">' + invCell(s) + '</td>' +
        '<td data-label="Domain renews">' + renew + '</td>' +
        '<td data-label="Online">' + online + '</td>' +
        '<td class="acts-cell" data-label="Actions"><button class="btn small ghost" data-check="' + s.id + '">Check</button> <button class="btn small ghost" data-edit-site="' + s.id + '">Edit</button></td>' +
        '</tr>';
    }).join('') || '<tr><td colspan="9" class="empty" style="padding:18px">No projects yet.</td></tr>';
  }

  function renderMoney() {
    var rows = periodEntries(), t = bookTotals(rows);
    $('moneyTiles').innerHTML = tile('Trading income recorded', gbp(t.sales), 'Includes unpaid invoices') + tile('Trading expenses recorded', gbp(t.costs), 'Includes unpaid bills') + tile('Recorded trading surplus', gbp(t.sales - t.costs), 'Before tax and adjustments');
    function categories(type) {
      var groups = {};
      rows.filter(function (r) { return r.type === type && (!r.treatment || r.treatment === 'trading'); }).forEach(function (r) { groups[r.category || 'Other'] = (groups[r.category || 'Other'] || 0) + Math.round(r.amount * 100); });
      return Object.keys(groups).sort().map(function (name) { return '<div class="row"><span>' + esc(name) + '</span><b>' + gbp(groups[name] / 100) + '</b></div>'; }).join('') || '<p class="empty">No entries in this period.</p>';
    }
    $('byInCat').innerHTML = categories('in'); $('byOutCat').innerHTML = categories('out');
    var f = $('ledgerFilter').value, query = $('ledgerSearch').value.toLowerCase();
    var shown = rows.filter(function (r) {
      return (f === 'all' || f === r.type || f === 'owed' && r.type === 'in' && !r.paid || f === 'bills' && r.type === 'out' && !r.paid || f === 'unmatched' && r.paid && !r.reconciled) &&
        [r.description, r.counterparty, r.ref, r.category, r.account, r._ventureName].join(' ').toLowerCase().includes(query);
    }).sort(function (a, b) { return b.date.localeCompare(a.date); });
    $('ledger').innerHTML = shown.map(function (r) {
      return '<tr><td>' + fmtDate(r.date) + '</td><td>' + esc(r.description) + '<small class="paidline">' + esc(r.paid ? 'Paid' : 'Unpaid') + (r.reconciled ? ' · Matched' : '') + (r.receipt ? ' · Document: ' + esc(r.receipt) : '') + '</small></td><td>' + esc(r.category) + '<small class="paidline">' + esc(r.treatment || 'trading') + '</small></td><td>' + esc(r._ventureName || D.venture.name) + '<small class="paidline">' + esc(r.counterparty || siteName(r.site)) + '</small></td><td class="num ' + r.type + '">' + (r.type === 'out' ? '−' : '') + gbp(r.amount) + '</td><td class="num">' + (activeVenture === 'company' ? '' : '<button class="link" data-edit-entry="' + esc(r.id) + '">Edit</button>') + '</td></tr>';
    }).join('') || '<tr><td colspan="6" class="empty">No transactions match these dates and filters.</td></tr>';
  }
  $('taxYear').onchange = renderMoney; $('ledgerFilter').onchange = renderMoney;

  // ----- forms -----
  function fill(form, obj) {
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') el.checked = !!obj[el.name]; else el.value = obj[el.name] == null ? '' : obj[el.name];
    });
  }
  function read(form) {
    var o = {};
    Array.prototype.forEach.call(form.elements, function (el) { if (el.name) o[el.name] = el.type === 'checkbox' ? el.checked : el.value; });
    return o;
  }
  document.querySelectorAll('[data-close]').forEach(function (b) { b.onclick = function () { b.closest('dialog').close(); }; });
  function saveItem(collection, form, dlg) {
    return api('save', { collection: collection, item: read(form) }).then(function (r) { if (r.error) return alert(r.error); dlg.close(); return load(); });
  }
  function del(collection, id, dlg) {
    if (!id || !confirm('Delete this for good?')) return;
    api('delete', { collection: collection, id: id }).then(function (r) { if (r.error) return alert(r.error); dlg.close(); load(); });
  }

  function editSite(id) {
    var s = D.sites.find(function (x) { return x.id === id; }) || { status: 'demo', build: 300, monthly: 30 };
    fill($('siteForm'), s); $('siteTitle').textContent = id ? 'Edit ' + s.name : 'Add project';
    $('siteDelete').style.visibility = id ? 'visible' : 'hidden'; $('siteDlg').showModal();
  }
  $('addSite').onclick = function () { editSite(null); };
  $('siteForm').onsubmit = function (e) { e.preventDefault(); saveItem('sites', this, $('siteDlg')); };
  $('siteDelete').onclick = function () { del('sites', $('siteForm').elements.id.value, $('siteDlg')); };

  function editEntry(id, preset) {
    var x = D.ledger.find(function (y) { return y.id === id; }) || Object.assign({ type: 'in', date: TODAY, paid: true, paidDate: TODAY, treatment: 'trading', vat: 0 }, preset || {});
    $('entryForm').elements.site.innerHTML = '<option value="">None</option>' + D.sites.map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + '</option>'; }).join('');
    fill($('entryForm'), x); $('entryTitle').textContent = id ? 'Edit entry' : 'Add entry';
    $('paidWrap').style.display = ''; $('entryProject').hidden = !D.venture || D.venture.kind !== 'web';
    $('entryDelete').style.visibility = id ? 'visible' : 'hidden'; $('entryDlg').showModal();
  }
  $('entryForm').elements.type.onchange = function () { $('paidWrap').style.display = ''; };
  $('addEntry').onclick = function () { editEntry(null); };
  $('entryForm').onsubmit = function (e) { e.preventDefault(); saveItem('ledger', this, $('entryDlg')); };
  $('entryDelete').onclick = function () { del('ledger', $('entryForm').elements.id.value, $('entryDlg')); };

  function editRem(id) {
    var r = D.reminders.find(function (x) { return x.id === id; }) || { repeat: 'yearly' };
    fill($('remForm'), r); $('remDelete').style.visibility = id ? 'visible' : 'hidden'; $('remDlg').showModal();
  }
  $('addReminder').onclick = function () { editRem(null); };
  $('remForm').onsubmit = function (e) { e.preventDefault(); saveItem('reminders', this, $('remDlg')); };
  $('remDelete').onclick = function () { del('reminders', $('remForm').elements.id.value, $('remDlg')); };

  // ----- actions anywhere on the page -----
  document.addEventListener('click', function (e) {
    var undo = e.target.closest('[data-undo-invoice]');
    if (undo) {
      var invoice = D.invoices.find(function (i) { return i.id === undo.dataset.undoInvoice; });
      if (!invoice || activeVenture === 'company') return;
      if (!confirm('Undo invoice ' + invoice.number + ' (' + gbp(invoice.total) + ')? This removes the invoice and its linked unpaid income entry. Its removal stays in Record history.')) return;
      undo.disabled = true;
      api('invoice-delete', { id: invoice.id }).then(function (r) {
        if (r.error) { alert(r.error); return; }
        return load();
      }).catch(function () { alert('Could not undo the invoice. Refresh the page and try again.'); }).finally(function () { undo.disabled = false; });
      return;
    }
    var inv = e.target.closest('[data-invoice]');
    if (inv) {
      var site = D.sites.find(function (x) { return x.id === inv.dataset.site; });
      var label = inv.dataset.invoice === 'build' ? 'the build invoice (' + gbp(site.build) + ')' : 'an invoice for the next 3 months (' + gbp(site.monthly * 3) + ')';
      if (!confirm('Create ' + label + ' for ' + site.name + '?')) return;
      var w = window.open('', '_blank');
      api('invoice', { site: site.id, kind: inv.dataset.invoice }).then(function (r) {
        if (r.error) { if (w) w.close(); alert(r.error); return; }
        if (w) w.location = '/admin/invoice.html?id=' + r.id + '&venture=' + encodeURIComponent(activeVenture);
        load();
      });
      return;
    }
    var t = e.target.closest('[data-edit-site],[data-edit-entry],[data-edit-rem],[data-done],[data-paid],[data-check]');
    if (!t) return;
    if (t.dataset.editSite) editSite(t.dataset.editSite);
    if (t.dataset.editEntry) editEntry(t.dataset.editEntry);
    if (t.dataset.editRem) editRem(t.dataset.editRem);
    if (t.dataset.done) api('reminder-done', { id: t.dataset.done }).then(load);
    if (t.dataset.paid) { var x = D.ledger.find(function (y) { return y.id === t.dataset.paid; }); x.paid = true; x.paidDate = TODAY; api('save', { collection: 'ledger', item: x }).then(function (r) { if (r.error) return alert(r.error); load(); }); }
    if (t.dataset.check) { t.disabled = true; t.textContent = 'Checking'; api('check', { id: t.dataset.check }).then(load); }
  });
  $('checkAll').onclick = function () {
    var b = this; b.disabled = true; b.textContent = 'Checking';
    var ids = D.sites.filter(function (s) { return s.url && s.status !== 'ended'; }).map(function (s) { return s.id; });
    ids.reduce(function (p, id) { return p.then(function () { return api('check', { id: id }); }); }, Promise.resolve())
      .then(load).then(function () { b.disabled = false; b.textContent = 'Check all sites'; });
  };
  $('csv').onclick = exportBooks;


  function fillBiz() { if (D.business) fill($('bizForm'), D.business); }
  $('bizForm').onsubmit = function (e) {
    e.preventDefault();
    api('business', read(this)).then(function (r) { $('bizMsg').style.color = r.error ? '' : 'var(--good)'; $('bizMsg').textContent = r.error || 'Saved.'; load(); });
  };

  load();
})();
