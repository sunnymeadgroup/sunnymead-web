// Dependencies are explicit; this feature has no import of the application entry point.
export function createBookModel(context) {
  function invoicesFor(id) {
    return (context.D.invoices || []).filter(function (i) {
      return i.site === id;
    });
  }

  function invPaid(inv) {
    var l = context.D.ledger.find(function (x) {
      return x.id === inv.ledgerId;
    });
    return l ? l.paid : false;
  }

  function siteName(id) {
    var s = context.D.sites.find(function (x) {
      return x.id === id;
    });
    return s ? s.name : '';
  }

  function sumMoney(rows) {
    return (
      rows.reduce(function (sum, r) {
        return sum + Math.round(Number(r.amount || 0) * 100);
      }, 0) / 100
    );
  }

  function bookTotals(rows) {
    var trading = rows.filter(function (r) {
      return !r.treatment || r.treatment === 'trading';
    });
    var income = trading.filter(function (r) {
        return r.type === 'in';
      }),
      expenses = trading.filter(function (r) {
        return r.type === 'out';
      });
    return {
      sales: sumMoney(income),
      costs: sumMoney(expenses),
      received: sumMoney(
        income.filter(function (r) {
          return r.paid;
        }),
      ),
      spent: sumMoney(
        expenses.filter(function (r) {
          return r.paid;
        }),
      ),
    };
  }

  function invoiceUrl(inv) {
    return (
      '/admin/invoice.html?id=' +
      encodeURIComponent(inv.id) +
      '&venture=' +
      encodeURIComponent(inv._venture || context.activeVenture)
    );
  }
  return { invoicesFor, invPaid, siteName, sumMoney, bookTotals, invoiceUrl };
}
