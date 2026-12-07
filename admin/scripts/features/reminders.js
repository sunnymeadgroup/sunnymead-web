// Dependencies are explicit; this feature has no import of the application entry point.
export function createReminders(context) {
  function renewals() {
    var list = [];
    context.D.sites.forEach(function (s) {
      if (s.domainRenews && s.status !== 'ended')
        list.push({
          kind: 'domain',
          due: s.domainRenews,
          title: (s.domain || s.name) + ' domain renewal',
          sub: s.name + (s.registrar ? ', ' + s.registrar : ''),
          site: s.id,
        });
    });
    // Subscription renewals: the day after the last invoiced 3 months ends
    context.D.sites.forEach(function (s) {
      if (s.status === 'ended' || !(s.monthly > 0)) return;
      var subs = (context.D.invoices || [])
        .filter(function (i) {
          return i.site === s.id && i.kind === 'sub';
        })
        .sort(function (a, b) {
          return b.periodTo.localeCompare(a.periodTo);
        });
      if (!subs.length) return;
      var next = context.addDaysISO(subs[0].periodTo, 1);
      list.push({
        kind: 'sub',
        due: next,
        title: s.name + ' subscription renewal',
        sub: 'Next 3 months, ' + context.gbp(s.monthly * 3) + '. Send the invoice a month before.',
        site: s.id,
      });
    });
    context.D.reminders.forEach(function (r) {
      if (r.due)
        list.push({
          kind: 'reminder',
          due: r.due,
          title: r.title,
          sub:
            (r.repeat !== 'none'
              ? 'Repeats ' + (r.repeat === 'monthly' ? 'monthly' : 'yearly')
              : 'One off') + (r.notes ? '. ' + r.notes : ''),
          id: r.id,
        });
    });
    return list.sort(function (a, b) {
      return a.due.localeCompare(b.due);
    });
  }

  function renewalRow(r) {
    var acts =
      r.kind === 'sub'
        ? '<button class="btn small" data-invoice="sub" data-site="' +
          r.site +
          '">Create invoice</button>'
        : r.kind === 'domain'
          ? '<button class="link" data-edit-site="' + r.site + '">Edit</button>'
          : '<button class="btn small ghost" data-done="' +
            r.id +
            '">Done</button> <button class="link" data-edit-rem="' +
            r.id +
            '">Edit</button>';
    return (
      '<div class="row"><div class="main"><b>' +
      context.esc(r.title) +
      '</b><small>' +
      context.fmtDate(r.due) +
      ' &middot; ' +
      context.esc(r.sub) +
      '</small></div><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:flex-end">' +
      context.dueChip(r.due) +
      acts +
      '</div></div>'
    );
  }

  function editRem(id) {
    var r = context.D.reminders.find(function (x) {
      return x.id === id;
    }) || { repeat: 'yearly' };
    context.fill(context.$('remForm'), r);
    context.$('remDelete').style.visibility = id ? 'visible' : 'hidden';
    context.$('remDlg').showModal();
  }
  return { renewals, renewalRow, editRem };
}
