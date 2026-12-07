// Dependencies are explicit; this feature has no import of the application entry point.
export function createOverview(context) {
  function render() {
    var clients = context.D.sites.filter(function (s) {
      return !s.own;
    });
    var live = clients.filter(function (s) {
      return s.status === 'live';
    });
    var mrr = live.reduce(function (a, s) {
      return a + (s.monthly || 0);
    }, 0);
    var owed = context.D.ledger.filter(function (x) {
      return x.type === 'in' && !x.paid;
    });
    var owedTotal = owed.reduce(function (a, x) {
      return a + x.amount;
    }, 0);
    var rn = context.renewals(),
      soon = rn.filter(function (r) {
        return context.daysUntil(r.due) <= 31;
      });
    var unpaidBuilds = clients.filter(function (s) {
      return s.build > 0 && s.status !== 'ended' && (!s.depositPaid || !s.balancePaid);
    });

    var period = context.periodEntries(),
      totals = context.bookTotals(period);
    context.$('tiles').innerHTML =
      context.tile(
        'Income received',
        context.gbp(totals.received),
        'Trading income · selected dates',
      ) +
      context.tile(
        'Expenses paid',
        context.gbp(totals.spent),
        'Trading expenses · selected dates',
      ) +
      context.tile(
        'Trading cash surplus',
        context.gbp(totals.received - totals.spent),
        'Before tax, assets and financing',
      ) +
      context.tile(
        'Customers owe',
        context.gbp(
          context.sumMoney(
            context.D.ledger.filter(function (x) {
              return x.type === 'in' && !x.paid;
            }),
          ),
        ),
        'All unpaid income',
      ) +
      context.tile(
        'Bills to pay',
        context.gbp(
          context.sumMoney(
            context.D.ledger.filter(function (x) {
              return x.type === 'out' && !x.paid;
            }),
          ),
        ),
        'All unpaid expenses',
      ) +
      context.tile(
        'Not matched',
        context.D.ledger.filter(function (x) {
          return x.paid && !x.reconciled;
        }).length,
        'Paid entries to match to statements',
      );

    context.$('ovRenewals').innerHTML = soon.length
      ? soon.map(context.renewalRow).join('')
      : '<p class="empty">Nothing due in the next month.</p>';
    context.$('ovOwed').innerHTML =
      owed.length || unpaidBuilds.length
        ? owed
            .map(function (x) {
              return (
                '<div class="row"><div class="main"><b>' +
                context.esc(x.description || x.category) +
                '</b><small>' +
                context.fmtDate(x.date) +
                (x.site ? ' &middot; ' + context.esc(context.siteName(x.site)) : '') +
                '</small></div><div style="display:flex;gap:10px;align-items:center"><b>' +
                context.gbp(x.amount) +
                '</b><button class="btn small ghost" data-paid="' +
                x.id +
                '">Mark paid</button></div></div>'
              );
            })
            .join('') +
          unpaidBuilds
            .map(function (s) {
              var left = (s.depositPaid ? 0 : s.build / 2) + (s.balancePaid ? 0 : s.build / 2);
              return (
                '<div class="row"><div class="main"><b>' +
                context.esc(s.name) +
                ' build</b><small>' +
                (s.depositPaid ? 'Deposit paid, balance to come' : 'Deposit and balance to come') +
                (s.status === 'demo' ? ' (still a demo)' : '') +
                '</small></div><div style="display:flex;gap:10px;align-items:center"><b>' +
                context.gbp(left) +
                '</b><button class="link" data-edit-site="' +
                s.id +
                '">Edit</button></div></div>'
              );
            })
            .join('')
        : '<p class="empty">Nobody owes you anything.</p>';

    context.renderSites();
    context.renderMoney();
    context.fillBiz();
    context.renderBooks();
    context.$('renewList').innerHTML = rn.length
      ? rn.map(context.renewalRow).join('')
      : '<p class="empty">No renewals yet. Add domain renewal dates to your websites, or add a reminder.</p>';
  }
  return { render };
}
