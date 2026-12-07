// Dependencies are explicit; this feature has no import of the application entry point.
export function createPresentation(context) {
  var $ = function (id) {
    return document.getElementById(id);
  };

  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };

  var gbp = function (n) {
    return (
      '£' +
      Number(n || 0).toLocaleString('en-GB', {
        minimumFractionDigits: n % 1 ? 2 : 0,
        maximumFractionDigits: 2,
      })
    );
  };

  var fmtDate = function (d) {
    return d
      ? new Date(d + 'T12:00:00').toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '';
  };

  var daysUntil = function (d) {
    return Math.round(
      (new Date(d + 'T12:00:00') - new Date(context.TODAY + 'T12:00:00')) / 86400000,
    );
  };

  function dueChip(d) {
    var n = daysUntil(d);
    if (n < 0)
      return '<span class="chip bad">' + -n + ' day' + (n === -1 ? '' : 's') + ' overdue</span>';
    if (n === 0) return '<span class="chip bad">Today</span>';
    if (n <= 30)
      return '<span class="chip warn">In ' + n + ' day' + (n === 1 ? '' : 's') + '</span>';
    return '<span class="chip good">In ' + n + ' days</span>';
  }

  function addDaysISO(d, n) {
    var x = new Date(d + 'T12:00:00Z');
    x.setUTCDate(x.getUTCDate() + n);
    return x.toISOString().slice(0, 10);
  }

  function tile(label, value, sub) {
    return (
      '<div class="tile"><span>' +
      label +
      '</span><b>' +
      value +
      '</b><small>' +
      esc(sub) +
      '</small></div>'
    );
  }
  return { $, esc, gbp, fmtDate, daysUntil, dueChip, addDaysISO, tile };
}
