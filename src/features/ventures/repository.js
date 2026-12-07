async function ventureRegistry(env) {
  return (
    (await env.DB.get('books_ventures', 'json')) || {
      company: {
        name: 'Sunnymead Group Ltd',
        yearStart: '01-01',
        companyNumber: '',
        registeredAddress: '',
      },
      ventures: [
        { id: 'sunnymead-web', name: 'Sunnymead Web', prefix: 'SW', status: 'active', kind: 'web' },
      ],
    }
  );
}

function scopedEnv(env, venture) {
  const storage = env.DB;
  const key = venture.id === 'sunnymead-web' ? 'data' : 'books:' + venture.id;
  return {
    ...env,
    VENTURE: venture,
    DB: {
      get: (_, format) => storage.get(key, format),
      put: (_, value) => storage.put(key, value),
    },
  };
}

export { ventureRegistry, scopedEnv };
