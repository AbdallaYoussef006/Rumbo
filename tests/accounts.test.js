/**
 * tests/accounts.test.js — sign up, sign in, sign out and bookings when there is no server
 * (js/features/accounts.js keeps them in the browser). Run: node --test tests/*.test.js
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const Accounts = require(path.join(__dirname, '..', 'js', 'features', 'accounts.js'));

const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), dump: () => [...m.values()].join('\n') }; };
// fetch: null → no server, so these tests cover the "saved in this browser" mode (tests/server.test.js covers the server)
const fresh = () => { const storage = memory(), session = memory(); return { acc: Accounts.create({ storage, session, notify: false, fetch: null }), storage, session }; };
const order = (id, date = '2030-01-01', total = 50) => ({ id, createdAt: new Date().toISOString(), items: [{ id: 3336, name: 'London Eye', cityId: 'london', qty: 2, date, total }], totals: { total } });

test('sign up checks the name, email and password, and refuses a second account with the same email', async () => {
  const { acc } = fresh();
  assert.equal((await acc.signUp({ name: '', email: 'a@b.co', password: 'secret1' })).code, 'name');
  assert.equal((await acc.signUp({ name: 'A', email: 'not-an-email', password: 'secret1' })).code, 'email');
  assert.equal((await acc.signUp({ name: 'A', email: 'a@b.co', password: '123' })).code, 'password');
  assert.equal((await acc.signUp({ name: 'A', email: 'A@B.co', password: 'secret1' })).ok, true);
  assert.equal((await acc.signUp({ name: 'B', email: 'a@b.co ', password: 'secret2' })).code, 'exists');
});

test('the password is never saved — only a salted hash', async () => {
  const { acc, storage } = fresh();
  await acc.signUp({ name: 'A', email: 'a@b.co', password: 'my-secret-pass' });
  assert.doesNotMatch(storage.dump(), /my-secret-pass/);
  const u = JSON.parse(storage.getItem('rumbo:accounts')).users[0];
  assert.match(u.salt, /^[0-9a-f]{32}$/);
  assert.match(u.hash, /^[0-9a-f]{64}$/);
});

test('sign in: right password works, wrong password or unknown email does not', async () => {
  const { acc } = fresh();
  await acc.signUp({ name: 'Abdalla', email: 'a@b.co', password: 'secret1' });
  acc.signOut();
  assert.equal(acc.current(), null);
  assert.equal((await acc.signIn({ email: 'a@b.co', password: 'wrong1' })).code, 'wrong-password');
  assert.equal((await acc.signIn({ email: 'x@b.co', password: 'secret1' })).code, 'no-account');
  assert.equal((await acc.signIn({ email: ' A@B.CO ', password: 'secret1' })).ok, true);
  assert.deepEqual(acc.current(), { name: 'Abdalla', email: 'a@b.co' });
});

test('"Remember me" off keeps the sign-in only for this browser session', async () => {
  const { acc, storage, session } = fresh();
  await acc.signUp({ name: 'A', email: 'a@b.co', password: 'secret1' });
  acc.signOut();
  await acc.signIn({ email: 'a@b.co', password: 'secret1', remember: false });
  assert.ok(session.getItem('rumbo:user'));
  assert.equal(storage.getItem('rumbo:user'), null);
});

test('bookings belong to the account that made them, newest first', async () => {
  const { acc } = fresh();
  assert.equal((await acc.addBooking(order('RB-0'))).code, 'signed-out');
  await acc.signUp({ name: 'A', email: 'a@b.co', password: 'secret1' });
  await acc.addBooking(order('RB-1'));
  await new Promise((r) => setTimeout(r, 5));
  await acc.addBooking(order('RB-2'));
  assert.deepEqual(acc.bookings().map((o) => o.id), ['RB-2', 'RB-1']);
  acc.signOut();
  await acc.signUp({ name: 'B', email: 'b@b.co', password: 'secret1' });
  assert.deepEqual(acc.bookings(), []);
});

test('broken saved data is ignored', () => {
  const { acc, storage } = fresh();
  storage.setItem('rumbo:accounts', 'garbage');
  storage.setItem('rumbo:user', '{"name":"Ghost","email":"ghost@b.co"}');   // e.g. an old sign-in with no account behind it
  assert.equal(acc.current(), null);
});
