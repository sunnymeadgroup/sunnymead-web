// Dependencies are explicit; this feature has no import of the application entry point.
export function createLedger(context) {
  function editEntry(id, preset) {
    var x =
      context.D.ledger.find(function (y) {
        return y.id === id;
      }) ||
      Object.assign(
        {
          type: 'in',
          date: context.TODAY,
          paid: true,
          paidDate: context.TODAY,
          treatment: 'trading',
          vat: 0,
        },
        preset || {},
      );
    context.$('entryForm').elements.site.innerHTML =
      '<option value="">None</option>' +
      context.D.sites
        .map(function (s) {
          return '<option value="' + s.id + '">' + context.esc(s.name) + '</option>';
        })
        .join('');
    context.fill(context.$('entryForm'), x);
    context.$('entryTitle').textContent = id ? 'Edit entry' : 'Add entry';
    context.$('paidWrap').style.display = '';
    context.$('entryProject').hidden = !context.D.venture || context.D.venture.kind !== 'web';
    context.$('entryDelete').style.visibility = id ? 'visible' : 'hidden';
    context.$('entryDlg').showModal();
  }
  return { editEntry };
}
