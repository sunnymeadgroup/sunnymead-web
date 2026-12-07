// Dependencies are explicit; this feature has no import of the application entry point.
export function createProjects(context) {
  function invCell(s) {
    if (s.own) return '';
    var inv = context.invoicesFor(s.id),
      build = inv.find(function (i) {
        return i.kind === 'build';
      });
    var subs = inv
      .filter(function (i) {
        return i.kind === 'sub';
      })
      .sort(function (a, b) {
        return a.periodFrom.localeCompare(b.periodFrom);
      });
    var out = '<div class="inv">';
    out += build
      ? '<span>Build: ' + context.invLink(build) + '</span>'
      : s.build > 0
        ? '<button class="btn small" data-invoice="build" data-site="' +
          s.id +
          '">Invoice 1: Build</button>'
        : '';
    if (subs.length) {
      var last = subs[subs.length - 1];
      out +=
        '<span>Care: ' +
        context.invLink(last) +
        '</span><small class="muted">Covered to ' +
        context.fmtDate(last.periodTo) +
        (subs.length > 1 ? ', ' + subs.length + ' invoices' : '') +
        '</small>';
    } else if (s.monthly > 0) {
      out +=
        '<button class="btn small ghost" data-invoice="sub" data-site="' +
        s.id +
        '">Invoice 2: First 3 months</button>';
    }
    return out + '</div>';
  }

  function projectSortValue(site) {
    if (context.projectSort.key === 'invoices')
      return (context.D.invoices || []).filter(function (inv) {
        return inv.site === site.id;
      }).length;
    if (context.projectSort.key === 'online')
      return site.lastCheck ? (site.lastCheck.ok ? 1 : 0) : null;
    if (['build', 'monthly'].includes(context.projectSort.key))
      return site.own ? null : Number(site[context.projectSort.key] || 0);
    return site[context.projectSort.key] == null || site[context.projectSort.key] === ''
      ? null
      : site[context.projectSort.key];
  }

  function compareProjects(a, b) {
    var av = projectSortValue(a),
      bv = projectSortValue(b);
    // Keep missing prices, renewal dates and uptime checks last in both directions.
    if (av === null && bv !== null) return 1;
    if (bv === null && av !== null) return -1;
    var result =
      av === null
        ? 0
        : typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : context.projectCollator.compare(String(av), String(bv));
    return result
      ? result * (context.projectSort.direction === 'asc' ? 1 : -1)
      : (a.jobNumber || 0) - (b.jobNumber || 0);
  }

  function renderSites() {
    context
      .$('projectsTable')
      .querySelectorAll('[data-project-sort]')
      .forEach(function (button) {
        var active = button.dataset.projectSort === context.projectSort.key;
        button
          .closest('th')
          .setAttribute(
            'aria-sort',
            active
              ? context.projectSort.direction === 'asc'
                ? 'ascending'
                : 'descending'
              : 'none',
          );
        button.querySelector('span').textContent = active
          ? context.projectSort.direction === 'asc'
            ? '↑'
            : '↓'
          : '↕';
      });
    var list = context.D.sites.slice().sort(compareProjects);
    context.$('siteList').innerHTML =
      list
        .map(function (s) {
          var c = s.lastCheck;
          var online = c
            ? (c.ok
                ? '<span class="chip good">Up</span>'
                : '<span class="chip bad">Down' +
                  (c.status ? ' (' + c.status + ')' : '') +
                  '</span>') +
              '<span class="paidline">' +
              new Date(c.at).toLocaleString('en-GB', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              }) +
              '</span>'
            : '<span class="muted" style="font-size:.85rem">Not checked</span>';
          var build = s.own
            ? '<span class="muted">Our own site</span>'
            : context.gbp(s.build) +
              '<span class="paidline">' +
              (s.depositPaid && s.balancePaid
                ? 'Paid in full'
                : s.depositPaid
                  ? 'Deposit paid, balance due'
                  : 'Deposit due') +
              '</span>';
          var renew = s.domainRenews
            ? context.fmtDate(s.domainRenews) +
              '<span class="paidline">' +
              context.dueChip(s.domainRenews) +
              '</span>'
            : s.domain
              ? '<span class="muted" style="font-size:.85rem">Add date</span>'
              : '<span class="muted">None</span>';
          return (
            '<tr>' +
            '<td data-label="Job number"><b>' +
            context.esc('JOB-' + String(s.jobNumber || '').padStart(4, '0')) +
            '</b><small class="paidline">' +
            (s.createdAt
              ? 'Created ' + context.fmtDate(s.createdAt.slice(0, 10))
              : 'Date not recorded') +
            '</small></td>' +
            '<td class="pname" data-label="Project"><b>' +
            context.esc(s.name) +
            '</b><small>' +
            context.esc(s.own ? 'Sunnymead' : s.client) +
            '</small>' +
            (s.url
              ? '<a href="' +
                context.esc(s.url) +
                '" target="_blank" rel="noopener">' +
                context.esc(s.url.replace(/^https?:\/\//, '').replace(/\/$/, '')) +
                '</a>'
              : '') +
            '</td>' +
            '<td data-label="Status"><span class="chip ' +
            s.status +
            '">' +
            s.status[0].toUpperCase() +
            s.status.slice(1) +
            '</span>' +
            (s.liveSince
              ? '<span class="paidline">since ' + context.fmtDate(s.liveSince) + '</span>'
              : '') +
            '</td>' +
            '<td data-label="Build">' +
            build +
            '</td>' +
            '<td class="num" data-label="Monthly">' +
            (s.own ? '' : context.gbp(s.monthly)) +
            '</td>' +
            '<td data-label="Invoices">' +
            invCell(s) +
            '</td>' +
            '<td data-label="Domain renews">' +
            renew +
            '</td>' +
            '<td data-label="Online">' +
            online +
            '</td>' +
            '<td class="acts-cell" data-label="Actions"><button class="btn small ghost" data-check="' +
            s.id +
            '">Check</button> <button class="btn small ghost" data-edit-site="' +
            s.id +
            '">Edit</button></td>' +
            '</tr>'
          );
        })
        .join('') ||
      '<tr><td colspan="9" class="empty" style="padding:18px">No projects yet.</td></tr>';
  }

  function editSite(id) {
    var s = context.D.sites.find(function (x) {
      return x.id === id;
    }) || { status: 'demo', build: 300, monthly: 30 };
    context.fill(context.$('siteForm'), s);
    context.$('siteTitle').textContent = id ? 'Edit ' + s.name : 'Add project';
    context.$('siteDelete').style.visibility = id ? 'visible' : 'hidden';
    context.$('siteDlg').showModal();
  }
  return { invCell, projectSortValue, compareProjects, renderSites, editSite };
}
