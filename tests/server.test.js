/**
 * tests/server.test.js — server.js keeps accounts and bookings in a JSON file, and the pages'
 * js/features/accounts.js talks to it. Run: node --test tests/*.test.js
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require(path.join(__dirname, '..', 'server.js'));
const Accounts = require(path.join(__dirname, '..', 'js', 'features', 'accounts.js'));

const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const order = (id, date = '2030-01-01') => ({ id, createdAt: new Date().toISOString(), items: [{ id: 3336, name: 'London Eye', cityId: 'london', qty: 2, date, total: 50 }], totals: { total: 50 } });

// a server on a free port with its own data file
async function start(file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rumbo-')), 'accounts.json')) {
  const server = createApp({ file });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = () => Accounts.create({ storage: memory(), session: memory(), notify: false, api: base });   // a fresh browser
  return { file, base, browser, stop: () => new Promise((ok) => { server.closeAllConnections?.(); server.close(ok); }) };
}

test('an account and its bookings are saved in the JSON file and come back when signing in from another browser', async () => {
  const s = await start();
  try {
    const laptop = s.browser();
    assert.equal(await laptop.hasServer(), true);
    assert.equal((await laptop.signUp({ name: 'Abdalla', email: 'A@b.co', password: 'secret1' })).ok, true);
    assert.deepEqual(await laptop.addBooking(order('RB-1')), { ok: true });
    assert.deepEqual(laptop.bookings().map((o) => o.id), ['RB-1']);

    const saved = JSON.parse(fs.readFileSync(s.file, 'utf8'));
    assert.equal(saved.users[0].email, 'a@b.co');
    assert.deepEqual(saved.bookings['a@b.co'].map((o) => o.id), ['RB-1']);
    assert.doesNotMatch(fs.readFileSync(s.file, 'utf8'), /secret1/, 'the password itself is never saved');

    const phone = s.browser();
    assert.equal(phone.current(), null);
    assert.equal((await phone.signIn({ email: 'a@b.co', password: 'secret1' })).ok, true);
    assert.deepEqual(phone.bookings().map((o) => o.id), ['RB-1'], 'old bookings are back after signing in');

    await phone.addBooking(order('RB-2'));
    await laptop.sync();
    assert.deepEqual(laptop.bookings().map((o) => o.id).sort(), ['RB-1', 'RB-2'], 'the other browser sees the new booking');
  } finally { await s.stop(); }
});

test('the server refuses bad sign-ins and a second account with the same email', async () => {
  const s = await start();
  try {
    const b = s.browser();
    await b.signUp({ name: 'A', email: 'a@b.co', password: 'secret1' });
    assert.equal((await s.browser().signUp({ name: 'B', email: ' A@B.CO', password: 'secret2' })).code, 'exists');
    assert.equal((await s.browser().signIn({ email: 'a@b.co', password: 'wrong1' })).code, 'wrong-password');
    assert.equal((await s.browser().signIn({ email: 'x@b.co', password: 'secret1' })).code, 'no-account');
    const post = (route, body, token) => fetch(s.base + 'api/' + route, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
    assert.equal((await post('signup', { name: 'C', email: 'c@b.co', password: '123' })).status, 400);
    assert.equal((await post('bookings', { order: order('RB-X') })).status, 401, 'no booking without signing in');
    assert.equal((await post('bookings', { order: order('RB-X') }, 'f'.repeat(48))).status, 401, 'made-up token');
    const bad = await fetch(s.base + 'api/signin', { method: 'POST', body: '{not json' });
    assert.equal(bad.status, 400);
  } finally { await s.stop(); }
});

test('signing out ends the sign-in on the server too', async () => {
  const s = await start();
  try {
    const b = s.browser();
    await b.signUp({ name: 'A', email: 'a@b.co', password: 'secret1' });
    const token = JSON.parse(fs.readFileSync(s.file, 'utf8')).sessions;
    assert.equal(Object.keys(token).length, 1);
    b.signOut();
    await new Promise((r) => setTimeout(r, 100));
    assert.equal(Object.keys(JSON.parse(fs.readFileSync(s.file, 'utf8')).sessions).length, 0);
    assert.equal(b.current(), null);
  } finally { await s.stop(); }
});

test('the data survives a restart of the server', async () => {
  const one = await start();
  const b = one.browser();
  await b.signUp({ name: 'A', email: 'a@b.co', password: 'secret1' });
  await b.addBooking(order('RB-1'));
  await one.stop();
  const two = await start(one.file);
  try {
    const c = two.browser();
    assert.equal((await c.signIn({ email: 'a@b.co', password: 'secret1' })).ok, true);
    assert.deepEqual(c.bookings().map((o) => o.id), ['RB-1']);
  } finally { await two.stop(); }
});

test('the data file, the server code and paths outside the site are never served', async () => {
  const s = await start();
  try {
    await s.browser().signUp({ name: 'A', email: 'a@b.co', password: 'secret1' });
    for (const p of ['data/accounts.json', 'server.js', '.gitignore', 'tests/server.test.js', '..%2F..%2Fetc%2Fpasswd', '%2e%2e/server.js']) {
      assert.equal((await fetch(s.base + p)).status, 404, p);
    }
    const home = await fetch(s.base);
    assert.equal(home.status, 200);
    assert.match(home.headers.get('content-type'), /text\/html/);
  } finally { await s.stop(); }
});
