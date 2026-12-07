// Dependencies are explicit; this feature has no import of the application entry point.
export function createBooksView(context) {
  function invLink(inv) {
    return (
      '<a href="/admin/invoice.html?id=' +
      inv.id +
      '" target="_blank">' +
      inv.number +
      '</a> <span class="chip ' +
      (context.invPaid(inv) ? 'good">Paid' : 'warn">Owed') +
      '</span>'
    );
  }

  function periodEntries() {
    var from = context.$('periodFrom').value,
      to = context.$('periodTo').value;
    if (from && to && from > to) {
      context.$('appErr').textContent = 'The start date must come before the end date.';
      return [];
    }
    context.$('appErr').textContent = '';
    return context.D.ledger.filter(function (r) {
      return (!from || r.date >= from) && (!to || r.date <= to);
    });
  }

  function renderBooks() {
    var rows = periodEntries(),
      t = context.bookTotals(rows);
    context.$('recentEntries').innerHTML =
      rows
        .slice()
        .sort(function (a, b) {
          return b.date.localeCompare(a.date);
        })
        .slice(0, 6)
        .map(function (r) {
          return (
            '<div class="row"><div class="main"><b>' +
            context.esc(r.description || r.category) +
            '</b><small>' +
            context.fmtDate(r.date) +
            ' · ' +
            context.esc(r._ventureName || context.D.venture.name) +
            '</small></div><b class="' +
            r.type +
            '">' +
            (r.type === 'out' ? '−' : '') +
            context.gbp(r.amount) +
            '</b></div>'
          );
        })
        .join('') || '<p class="empty">Start by adding an income or expense transaction.</p>';
    var invoices = (context.D.invoices || []).filter(function (inv) {
      return (
        (!context.$('periodFrom').value || inv.date >= context.$('periodFrom').value) &&
        (!context.$('periodTo').value || inv.date <= context.$('periodTo').value)
      );
    });
    context.$('invoiceList').innerHTML =
      invoices
        .slice()
        .sort(function (a, b) {
          return b.date.localeCompare(a.date);
        })
        .map(function (inv) {
          var paid = context.invPaid(inv),
            customer = inv.customer || context.siteName(inv.site),
            overdue = !paid && inv.due < context.TODAY;
          return (
            '<tr><td><a href="' +
            context.invoiceUrl(inv) +
            '" target="_blank" rel="noopener">' +
            context.esc(inv.number) +
            '</a><small class="paidline">' +
            context.esc(inv._ventureName || context.D.venture.name) +
            '</small></td><td>' +
            context.esc(customer) +
            '</td><td>' +
            context.fmtDate(inv.date) +
            '</td><td>' +
            context.fmtDate(inv.due) +
            '</td><td class="num">' +
            context.gbp(inv.total) +
            '</td><td><span class="chip ' +
            (paid ? 'good' : overdue ? 'bad' : 'warn') +
            '">' +
            (paid ? 'Paid' : overdue ? 'Overdue' : 'Unpaid') +
            '</span></td><td>' +
            (!paid && context.activeVenture !== 'company'
              ? '<button class="link" data-paid="' +
                context.esc(inv.ledgerId) +
                '">Mark paid</button> <button class="link" style="margin-left:12px;color:var(--bad)" data-undo-invoice="' +
                context.esc(inv.id) +
                '">Undo invoice</button>'
              : '') +
            '</td></tr>'
          );
        })
        .join('') || '<tr><td colspan="7" class="empty">No invoices in this period.</td></tr>';
    var report = [
      ['Trading income recorded (gross)', t.sales],
      ['Trading expenses recorded (gross)', t.costs],
      [
        'Recorded trading surplus (before adjustments)',
        Math.round((t.sales - t.costs) * 100) / 100,
      ],
      ['Trading income received', t.received],
      ['Trading expenses paid', t.spent],
      ['Trading cash surplus', Math.round((t.received - t.spent) * 100) / 100],
    ];
    ['asset', 'finance', 'transfer'].forEach(function (kind) {
      var items = rows.filter(function (r) {
        return r.treatment === kind;
      });
      report.push([
        {
          asset: 'Asset movements',
          finance: 'Capital / loan / owner funds',
          transfer: 'Internal transfers',
        }[kind] + ' · money in',
        context.sumMoney(
          items.filter(function (r) {
            return r.type === 'in';
          }),
        ),
      ]);
      report.push([
        {
          asset: 'Asset movements',
          finance: 'Capital / loan / owner funds',
          transfer: 'Internal transfers',
        }[kind] + ' · money out',
        context.sumMoney(
          items.filter(function (r) {
            return r.type === 'out';
          }),
        ),
      ]);
    });
    var vatIn =
      rows
        .filter(function (r) {
          return r.type === 'in';
        })
        .reduce(function (sum, r) {
          return sum + Math.round((r.vat || 0) * 100);
        }, 0) / 100;
    var vatOut =
      rows
        .filter(function (r) {
          return r.type === 'out';
        })
        .reduce(function (sum, r) {
          return sum + Math.round((r.vat || 0) * 100);
        }, 0) / 100;
    report.push(['VAT entered on money in', vatIn], ['VAT entered on money out', vatOut]);
    context.$('reportSummary').innerHTML =
      '<h2>Period summary</h2>' +
      report
        .map(function (line) {
          return (
            '<div class="report-line"><span>' +
            context.esc(line[0]) +
            '</span><b>' +
            context.gbp(line[1]) +
            '</b></div>'
          );
        })
        .join('') +
      '<p class="muted" style="margin-top:16px">These are bookkeeping totals, not statutory accounts or a tax return. VAT amounts are entered manually; reports include gross amounts and do not calculate VAT payable.</p>';
    context.$('auditList').innerHTML =
      (context.D.audit || [])
        .slice()
        .sort(function (a, b) {
          return b.at.localeCompare(a.at);
        })
        .slice(0, 20)
        .map(function (event) {
          return (
            '<div class="row"><div class="main"><b>' +
            context.esc(
              (event.changes || [])
                .map(function (change) {
                  return change.collection + (change.id ? ' ' + change.id : '');
                })
                .join(', '),
            ) +
            '</b><small>' +
            context.esc(new Date(event.at).toLocaleString('en-GB')) +
            ' · ' +
            context.esc(event.actor) +
            (event._ventureName ? ' · ' + context.esc(event._ventureName) : '') +
            '</small></div></div>'
          );
        })
        .join('') || '<p class="empty">No changes recorded yet.</p>';
    if (context.activeVenture === 'company') {
      document
        .querySelectorAll('[data-edit-site],[data-edit-rem],[data-done],[data-paid],[data-invoice]')
        .forEach(function (button) {
          button.hidden = true;
        });
    }
  }

  function exportBooks() {
    var quote = function (value) {
      return '"' + String(value == null ? '' : value).replace(/"/g, '""') + '"';
    };
    var headers = [
      'Trading name',
      'Date',
      'Money direction',
      'Treatment',
      'Category',
      'Customer / supplier',
      'Description',
      'Gross GBP',
      'VAT entered GBP',
      'Net GBP',
      'Paid',
      'Payment date',
      'Due date',
      'Account',
      'Statement matched',
      'Reference',
      'Receipt / document',
    ];
    var lines = periodEntries()
      .slice()
      .sort(function (a, b) {
        return a.date.localeCompare(b.date);
      })
      .map(function (r) {
        return [
          r._ventureName || context.D.venture.name,
          r.date,
          r.type === 'in' ? 'In' : 'Out',
          r.treatment || 'trading',
          r.category,
          r.counterparty,
          r.description,
          Number(r.amount).toFixed(2),
          Number(r.vat || 0).toFixed(2),
          ((Math.round(r.amount * 100) - Math.round((r.vat || 0) * 100)) / 100).toFixed(2),
          r.paid ? 'Yes' : 'No',
          r.paidDate,
          r.due,
          r.account,
          r.reconciled ? 'Yes' : 'No',
          r.ref,
          r.receipt,
        ]
          .map(function (v) {
            var text = String(v == null ? '' : v);
            return quote(/^[=+@-]/.test(text) ? "'" + text : text);
          })
          .join(',');
      });
    context.downloadFile(
      'sunnymead-books-' +
        context.activeVenture +
        '-' +
        context.$('periodFrom').value +
        '-to-' +
        context.$('periodTo').value +
        '.csv',
      '\uFEFF' + [headers.map(quote).join(',')].concat(lines).join('\r\n'),
      'text/csv;charset=utf-8',
    );
  }

  function renderMoney() {
    var rows = periodEntries(),
      t = context.bookTotals(rows);
    context.$('moneyTiles').innerHTML =
      context.tile('Trading income recorded', context.gbp(t.sales), 'Includes unpaid invoices') +
      context.tile('Trading expenses recorded', context.gbp(t.costs), 'Includes unpaid bills') +
      context.tile(
        'Recorded trading surplus',
        context.gbp(t.sales - t.costs),
        'Before tax and adjustments',
      );
    function categories(type) {
      var groups = {};
      rows
        .filter(function (r) {
          return r.type === type && (!r.treatment || r.treatment === 'trading');
        })
        .forEach(function (r) {
          groups[r.category || 'Other'] =
            (groups[r.category || 'Other'] || 0) + Math.round(r.amount * 100);
        });
      return (
        Object.keys(groups)
          .sort()
          .map(function (name) {
            return (
              '<div class="row"><span>' +
              context.esc(name) +
              '</span><b>' +
              context.gbp(groups[name] / 100) +
              '</b></div>'
            );
          })
          .join('') || '<p class="empty">No entries in this period.</p>'
      );
    }
    context.$('byInCat').innerHTML = categories('in');
    context.$('byOutCat').innerHTML = categories('out');
    var f = context.$('ledgerFilter').value,
      query = context.$('ledgerSearch').value.toLowerCase();
    var shown = rows
      .filter(function (r) {
        return (
          (f === 'all' ||
            f === r.type ||
            (f === 'owed' && r.type === 'in' && !r.paid) ||
            (f === 'bills' && r.type === 'out' && !r.paid) ||
            (f === 'unmatched' && r.paid && !r.reconciled)) &&
          [r.description, r.counterparty, r.ref, r.category, r.account, r._ventureName]
            .join(' ')
            .toLowerCase()
            .includes(query)
        );
      })
      .sort(function (a, b) {
        return b.date.localeCompare(a.date);
      });
    context.$('ledger').innerHTML =
      shown
        .map(function (r) {
          return (
            '<tr><td>' +
            context.fmtDate(r.date) +
            '</td><td>' +
            context.esc(r.description) +
            '<small class="paidline">' +
            context.esc(r.paid ? 'Paid' : 'Unpaid') +
            (r.reconciled ? ' · Matched' : '') +
            (r.receipt ? ' · Document: ' + context.esc(r.receipt) : '') +
            '</small></td><td>' +
            context.esc(r.category) +
            '<small class="paidline">' +
            context.esc(r.treatment || 'trading') +
            '</small></td><td>' +
            context.esc(r._ventureName || context.D.venture.name) +
            '<small class="paidline">' +
            context.esc(r.counterparty || context.siteName(r.site)) +
            '</small></td><td class="num ' +
            r.type +
            '">' +
            (r.type === 'out' ? '−' : '') +
            context.gbp(r.amount) +
            '</td><td class="num">' +
            (context.activeVenture === 'company'
              ? ''
              : '<button class="link" data-edit-entry="' + context.esc(r.id) + '">Edit</button>') +
            '</td></tr>'
          );
        })
        .join('') ||
      '<tr><td colspan="6" class="empty">No transactions match these dates and filters.</td></tr>';
  }
  return { invLink, periodEntries, renderBooks, exportBooks, renderMoney };
}
