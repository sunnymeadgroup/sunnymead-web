// Dependencies are explicit; this feature has no import of the application entry point.
export function createApi(context) {
  function api(path, body) {
    return fetch(
      '/api/' +
        path +
        '?venture=' +
        encodeURIComponent(
          context.activeVenture === 'company' ? 'sunnymead-web' : context.activeVenture,
        ),
      body === undefined
        ? { credentials: 'same-origin' }
        : {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
          },
    ).then(function (r) {
      return r.json().then(function (j) {
        j._status = r.status;
        return j;
      });
    });
  }
  return { api };
}
