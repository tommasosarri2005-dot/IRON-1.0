/** Il peso condiviso tra IRON e YOLK, con un GitHub finto. Questo file è identico nelle due app. */
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import './setup.js';

const { mergeWeights } = await import('../js/stormo/weight-merge.js');

const NONE = { days: {}, goal: null };
const TOKEN = `github_pat_${'a'.repeat(30)}`;
const weights = (days, goal = null) => ({ days, goal });

/* ---------- GitHub finto ---------- */

const github = {};
const reply = (status, body) => ({ ok: status < 300, status, json: async () => body });

globalThis.fetch = async (url, { method = 'GET', body } = {}) => {
  if (github.isOffline) throw new TypeError('Load failed');
  if (github.error) return reply(github.error, {});
  if (!url.endsWith('/contents/peso.json')) return reply(200, { private: github.isPrivate });
  if (method === 'GET') {
    const { content, sha } = github.stale || github;
    return content ? reply(200, { content, sha }) : reply(404, {});
  }
  await github.beforeWrite?.();
  const { content, sha = null } = JSON.parse(body);
  if (sha !== github.sha) return reply(409, {});
  github.writes++;
  Object.assign(github, { content, sha: `sha${github.writes}`, stale: null });
  return reply(200, {});
};

const sharedFile = () => JSON.parse(atob(github.content));
const other = (days, goal = null) => {
  const count = github.content ? sharedFile().count + 1 : 1;
  Object.assign(github, {
    content: btoa(JSON.stringify({ count, days, goal })),
    sha: `altra${count}`,
  });
};

globalThis.document = { hidden: false, addEventListener() {} };
globalThis.addEventListener = () => {};

/** Un'app con la sua memoria, come se fosse su una pagina a parte. */
async function openApp(name, data = weights({})) {
  const link = await import(`../js/stormo/weight-link.js?${name}`);
  const app = {
    data,
    ...link,
    sync: link.syncWeights,
    connect: () => link.connect({ repo: 'tommaso/stormo-dati', token: TOKEN }),
  };
  link.startWeightLink({
    storageKey: `${name}-link`,
    read: () => app.data,
    write: (next) => {
      app.data = next;
    },
    onStatus() {},
  });
  return app;
}

beforeEach(() => {
  Object.assign(github, {
    content: null,
    sha: null,
    stale: null,
    isPrivate: true,
    isOffline: false,
    error: null,
    beforeWrite: null,
    writes: 0,
  });
});

/* ---------- Unione ---------- */

test('una pesata nuova passa da una parte all’altra', () => {
  const base = weights({ '2027-01-01': 80 });
  const local = weights({ '2027-01-01': 80, '2027-01-02': 79.8 });
  const remote = weights({ '2027-01-01': 80, '2027-01-03': 79.6 });
  assert.deepEqual(mergeWeights(base, local, remote).days, {
    '2027-01-01': 80,
    '2027-01-02': 79.8,
    '2027-01-03': 79.6,
  });
});

test('correzioni e cancellazioni passano, e chi non ha toccato niente si adegua', () => {
  const base = weights({ '2027-01-01': 80, '2027-01-02': 79 });
  assert.deepEqual(mergeWeights(base, base, weights({ '2027-01-01': 81 })).days, {
    '2027-01-01': 81,
  });
  assert.deepEqual(mergeWeights(base, weights({ '2027-01-01': 82 }), base).days, {
    '2027-01-01': 82,
  });
});

test('un’app che ha perso i dati li riprende invece di cancellarli all’altra', () => {
  const base = weights({ '2027-01-01': 80, '2027-01-02': 79 }, 70);
  assert.deepEqual(mergeWeights(base, NONE, base), base);
});

test('l’obiettivo di partenza di un’app nuova non copre quello già scelto', () => {
  assert.equal(mergeWeights(NONE, weights({}, 70), weights({}, 74)).goal, 74);
  assert.equal(mergeWeights(weights({}, 74), weights({}, 72), weights({}, 74)).goal, 72);
  assert.equal(mergeWeights(NONE, weights({}, 70), NONE).goal, 70);
});

test('i valori impossibili non passano', () => {
  const remote = { days: { '2027-01-01': 'x', ieri: 80, '2027-01-02': 9999 }, goal: -1 };
  assert.deepEqual(mergeWeights(NONE, NONE, remote), NONE);
});

/* ---------- Le due app ---------- */

test('IRON porta lo storico, YOLK lo riceve; poi ognuna vede le modifiche dell’altra', async () => {
  const iron = await openApp('iron', weights({ '2026-12-01': 78, '2026-12-20': 77.4 }, 72));
  const yolk = await openApp('yolk');
  await iron.connect();
  await yolk.connect();
  assert.deepEqual(yolk.data, iron.data);

  yolk.data = weights({ ...yolk.data.days, '2027-01-04': 77 }, 72);
  await yolk.sync();
  await iron.sync();
  assert.equal(iron.data.days['2027-01-04'], 77);

  iron.data = weights({ '2026-12-20': 77.4, '2027-01-04': 76.9 }, 71);
  await iron.sync();
  await yolk.sync();
  assert.deepEqual(yolk.data, weights({ '2026-12-20': 77.4, '2027-01-04': 76.9 }, 71));
});

test('se niente è cambiato non scrive', async () => {
  const app = await openApp('fermo', weights({ '2027-01-01': 80 }));
  await app.connect();
  await app.sync();
  await app.sync();
  assert.equal(github.writes, 1);
});

test('senza rete tiene tutto e recupera dopo', async () => {
  const app = await openApp('rete', weights({ '2027-01-01': 80 }));
  await app.connect();
  github.isOffline = true;
  app.data = weights({ '2027-01-01': 80, '2027-01-02': 79 });
  await app.sync();
  assert.equal(app.linkInfo().status, 'offline');
  github.isOffline = false;
  await app.sync();
  assert.equal(app.linkInfo().status, 'ready');
  assert.equal(sharedFile().days['2027-01-02'], 79);
});

test('se l’altra app scrive nello stesso momento non si perde nessuna pesata', async () => {
  const app = await openApp('gara', weights({ '2027-01-01': 80 }));
  await app.connect();
  app.data = weights({ '2027-01-01': 80, '2027-01-02': 79 });
  github.beforeWrite = () => {
    github.beforeWrite = null;
    other({ '2027-01-01': 80, '2027-01-03': 78 });
  };
  await app.sync();
  const all = { '2027-01-01': 80, '2027-01-02': 79, '2027-01-03': 78 };
  assert.deepEqual(app.data.days, all);
  assert.deepEqual(sharedFile().days, all);
});

test('una pesata scritta durante lo scambio non va persa', async () => {
  const app = await openApp('durante', weights({ '2027-01-01': 80 }));
  await app.connect();
  other({ '2027-01-01': 80, '2027-01-02': 79 });
  app.data = weights({ '2027-01-01': 80.5 });
  github.beforeWrite = () => {
    github.beforeWrite = null;
    app.data = weights({ '2027-01-01': 80.5, '2027-01-03': 78 });
  };
  await app.sync();
  const all = { '2027-01-01': 80.5, '2027-01-02': 79, '2027-01-03': 78 };
  assert.deepEqual(app.data.days, all);
  assert.deepEqual(sharedFile().days, all);
});

test('una lettura vecchia non cancella la pesata appena scritta', async () => {
  const app = await openApp('vecchia', weights({ '2027-01-01': 80 }));
  await app.connect();
  const old = { content: github.content, sha: github.sha };
  app.data = weights({ '2027-01-01': 80, '2027-01-02': 79 });
  await app.sync();
  github.stale = old;
  github.beforeWrite = () => {
    github.stale = null;
  };
  await app.sync();
  assert.equal(app.data.days['2027-01-02'], 79);
  assert.equal(sharedFile().days['2027-01-02'], 79);
});

test('se il file comune sparisce si ricrea', async () => {
  const app = await openApp('sparito', weights({ '2027-01-01': 80, '2027-01-02': 79 }));
  await app.connect();
  Object.assign(github, { content: null, sha: null });
  await app.sync();
  assert.deepEqual(app.data.days, { '2027-01-01': 80, '2027-01-02': 79 });
  assert.deepEqual(sharedFile().days, app.data.days);
});

test('un backup vecchio non cancella le pesate più recenti', async () => {
  const app = await openApp('backup', weights({ '2027-01-01': 80, '2027-01-02': 79 }));
  await app.connect();
  app.data = weights({ '2027-01-01': 80 });
  app.forgetAgreement();
  await app.sync();
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(app.data.days['2027-01-02'], 79);
});

test('un repo pubblico o una chiave sbagliata non si collegano', async () => {
  const app = await openApp('pubblico', weights({ '2027-01-01': 80 }));
  github.isPrivate = false;
  await assert.rejects(app.connect(), { reason: 'public' });
  github.error = 401;
  await assert.rejects(app.connect(), { reason: 'denied' });
  assert.equal(app.linkInfo(), null);
  assert.equal(github.writes, 0);
});

test('un file comune rovinato si segnala e non si sovrascrive', async () => {
  const app = await openApp('rovinato', weights({ '2027-01-01': 80 }));
  await app.connect();
  github.content = btoa('{ rotto');
  app.data = weights({ '2027-01-01': 80, '2027-01-02': 79 });
  await app.sync();
  assert.equal(app.linkInfo().status, 'broken');
  assert.equal(github.writes, 1);
  assert.equal(app.data.days['2027-01-02'], 79);
});

test('il codice passa da un’app all’altra e si riconosce quando è sbagliato', async () => {
  const app = await openApp('codice');
  await app.connect();
  const expected = { repo: 'tommaso/stormo-dati', token: TOKEN };
  assert.deepEqual(app.readLinkCode(` ${app.createLinkCode()}\n`), expected);
  assert.equal(app.readLinkCode('ciao'), null);
  assert.equal(app.readLinkCode(''), null);
  assert.deepEqual(
    app.readCredentials('https://github.com/tommaso/stormo-dati.git', TOKEN),
    expected,
  );
  assert.equal(app.readCredentials('stormo-dati', TOKEN), null);
});

test('scollegata, l’app tiene le pesate e non tocca il file comune', async () => {
  const app = await openApp('scollegata', weights({ '2027-01-01': 80 }));
  await app.connect();
  app.disconnect();
  app.data = weights({});
  app.noticeWeights();
  await app.sync();
  assert.deepEqual(sharedFile().days, { '2027-01-01': 80 });
});
