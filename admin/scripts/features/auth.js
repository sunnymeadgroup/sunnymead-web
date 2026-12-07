// Dependencies are explicit; this feature has no import of the application entry point.
export function createAuth(context) {
  function startGoogleLogin() {
    if (context.googleStarted) return;
    context.googleStarted = true;
    context
      .api('auth-config')
      .then(function (config) {
        if (!config.googleEnabled) {
          context.$('loginErr').textContent =
            'Google sign-in is not configured. Check the Google settings in Cloudflare.';
          return;
        }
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
              context.$('loginErr').textContent = '';
              context
                .api('google-login', { credential: response.credential })
                .then(function (r) {
                  if (r.error) {
                    context.$('loginErr').textContent = r.error;
                    context.googleStarted = false;
                    startGoogleLogin();
                  } else {
                    google.accounts.id.disableAutoSelect();
                    context.load();
                  }
                })
                .catch(function () {
                  context.$('loginErr').textContent =
                    'Could not sign in. Refresh the page and try again.';
                });
            },
          });
          context.$('googleLogin').hidden = false;
          context.$('googleButton').textContent = '';
          google.accounts.id.renderButton(context.$('googleButton'), {
            type: 'standard',
            theme: 'outline',
            size: 'large',
            text: 'signin_with',
            shape: 'rectangular',
          });
        };
        script.onerror = function () {
          context.$('loginErr').textContent =
            'Google sign-in could not load. Refresh the page and try again.';
        };
        document.head.appendChild(script);
      })
      .catch(function () {
        context.googleStarted = false;
      });
  }
  return { startGoogleLogin };
}
