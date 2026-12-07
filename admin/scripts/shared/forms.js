// Dependencies are explicit; this feature has no import of the application entry point.
export function createForms(context) {
  function downloadFile(name, content, type) {
    var url = URL.createObjectURL(new Blob([content], { type: type })),
      link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function fill(form, obj) {
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') el.checked = !!obj[el.name];
      else el.value = obj[el.name] == null ? '' : obj[el.name];
    });
  }

  function read(form) {
    var o = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (el.name) o[el.name] = el.type === 'checkbox' ? el.checked : el.value;
    });
    return o;
  }

  function saveItem(collection, form, dlg) {
    return context.api('save', { collection: collection, item: read(form) }).then(function (r) {
      if (r.error) return alert(r.error);
      dlg.close();
      return context.load();
    });
  }

  function del(collection, id, dlg) {
    if (!id || !confirm('Delete this for good?')) return;
    context.api('delete', { collection: collection, id: id }).then(function (r) {
      if (r.error) return alert(r.error);
      dlg.close();
      context.load();
    });
  }
  return { downloadFile, fill, read, saveItem, del };
}
