/**
 * tests/features.test.js — checks search, filters, price conversion, the cart's prices and promo codes,
 * and that every city has its hero photo.
 * Run: node --test tests/          (all test files)
 * Uses only Node's built-in test runner — nothing to install.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
globalThis.window = globalThis;
require(path.join(root, 'data', 'database.js'));
const TravelDB = require(path.join(root, 'js', 'core', 'travelDB.js'));
const Cart = require(path.join(root, 'js', 'features', 'cart.js'));

test.before(() => TravelDB.load());

/* ---------------- search ---------------- */

test('search finds experiences by name, ignoring capitals', () => {
  const r = TravelDB.search('PYRAMIDS');
  assert.ok(r.experiences.length > 0);
  assert.ok(r.experiences.some((e) => e.cityId === 'cairo'));
});

test('search with nothing typed gives no results', () => {
  for (const q of ['', '   ']) {
    const r = TravelDB.search(q);
    assert.equal(r.cities.length + r.locations.length + r.experiences.length, 0);
  }
});

test('search does not break on HTML or odd characters', () => {
  for (const q of ['<script>', '"><img src=x>', '%%', '(((', '\\']) assert.doesNotThrow(() => TravelDB.search(q));
});

test('search keeps to the result limit', () => {
  assert.ok(TravelDB.search('a', 5).experiences.length <= 5);
});

/* ---------------- filters ---------------- */

test('filter by maximum price keeps only priced experiences at or under it', () => {
  const list = TravelDB.experiences({ city: 'paris', maxPrice: 50 });
  assert.ok(list.length > 0);
  for (const e of list) assert.ok(e.price.from != null && e.price.from <= 50);
});

test('filter by free cancellation and minimum rating', () => {
  for (const e of TravelDB.experiences({ freeCancellation: true })) assert.equal(e.freeCancellation, true);
  for (const e of TravelDB.experiences({ minRating: 4.5 })) assert.ok(e.rating >= 4.5);
});

test('sort by rating puts the best rated first', () => {
  const r = TravelDB.experiences({ city: 'rome', sort: 'rating' }).map((e) => e.rating || 0);
  for (let i = 1; i < r.length; i++) assert.ok(r[i - 1] >= r[i]);
});

test('a ticket sold in two cities opens in the city it was asked for', () => {
  const seen = new Map();
  let pair = null;
  for (const e of TravelDB.experiences()) {
    if (seen.has(e.id) && seen.get(e.id) !== e.cityId) { pair = [e.id, seen.get(e.id), e.cityId]; break; }
    seen.set(e.id, e.cityId);
  }
  assert.ok(pair, 'the data has shared ids');
  const [id, first, second] = pair;
  assert.equal(TravelDB.experience(id, second).cityId, second);
  assert.equal(TravelDB.experience(id, first).cityId, first);
});

/* ---------------- price conversion (js/core/locale.js) ---------------- */

// load locale.js in its own sandbox, as if the visitor had chosen this currency
function loadLocale(currency, lang = 'en') {
  const saved = { 'rumbo:currency': currency, 'rumbo:lang': lang };
  const ctx = {
    localStorage: { getItem: (k) => saved[k] ?? null, setItem() {} },
    document: { documentElement: {}, querySelectorAll: () => [] },
    addEventListener() {},
    Intl, Number, Math, String, Object, Array, JSON, isNaN,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'js', 'core', 'locale.js'), 'utf8'), ctx);
  return ctx.Locale;
}
const amount = (s) => Number(String(s).replace(/[^\d,.-]/g, '').replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.'));

test('USD prices stay as they are', () => {
  const L = loadLocale('USD');
  assert.equal(L.money(10), '$10.00');
  assert.equal(L.money(null), '—');
});

test('every currency converts with its rate and never shows NaN', () => {
  const codes = Object.keys(loadLocale('USD').RATES);
  assert.ok(codes.length >= 40);
  for (const code of codes) {
    const L = loadLocale(code);
    const text = L.money(100, true);
    assert.doesNotMatch(text, /NaN|undefined|Infinity/, code);
    assert.equal(amount(text), Math.round(100 * L.RATES[code]), `${code}: ${text}`);
  }
});

test('an unknown saved currency falls back to USD', () => {
  assert.equal(loadLocale('XXX').currency, 'USD');
});

/* ---------------- cart prices and promo codes (js/features/cart.js) ---------------- */

const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const priced = () => TravelDB.experiences({ sort: 'priceAsc' }).filter((e) => e.price.from != null && e.price.type !== 'PER_GROUP');

test('cart totals: quantity times the price, and RUMBO10 takes 10% off', () => {
  const cart = Cart.create({ storage: memory(), db: TravelDB });
  const e = priced()[50];
  cart.add(e.id, { qty: 3 });
  const t = cart.totals();
  assert.equal(t.subtotal, Math.round(e.price.from * 3 * 100) / 100);
  assert.equal(cart.applyPromo('rumbo10').ok, true);
  assert.equal(cart.totals().discount, Math.round(t.subtotal * 0.1 * 100) / 100);
});

test('a new cart line starts with the travelers and date from the home search bar', () => {
  const s = memory();
  const soon = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10);
  s.setItem('rumbo:trip-search', JSON.stringify({ guests: 3, date: soon }));
  const cart = Cart.create({ storage: s, db: TravelDB });
  const [a, b] = priced();
  cart.add(a.id);
  assert.equal(cart.get(a.id).qty, 3);
  assert.equal(cart.get(a.id).date, soon);
  cart.add(a.id);                                   // adding it again still adds one
  assert.equal(cart.get(a.id).qty, 4);
  cart.add(b.id, { qty: 1 });                       // an explicit number wins
  assert.equal(cart.get(b.id).qty, 1);
  s.setItem('rumbo:trip-search', JSON.stringify({ guests: 2, date: '2020-01-01' }));
  const c = priced()[2];
  cart.add(c.id);
  assert.equal(cart.get(c.id).date, null, 'a past date is not used');
});

test('TRIP20 needs an order of at least $200', () => {
  const cart = Cart.create({ storage: memory(), db: TravelDB });
  cart.add(priced()[0].id, { qty: 1 });
  assert.equal(cart.applyPromo('TRIP20').ok, false);
  assert.equal(cart.applyPromo('NOPE').ok, false);
});

test('quantity never goes over 20 or below 1', () => {
  const cart = Cart.create({ storage: memory(), db: TravelDB });
  const id = priced()[0].id;
  cart.add(id, { qty: 999 });
  assert.equal(cart.get(id).qty, 20);
  cart.setQty(id, -3);                      // below 1 removes the line or keeps it at 1 — never a negative count
  const line = cart.get(id);
  assert.ok(!line || line.qty >= 1);
});

test('broken saved cart data is ignored instead of breaking the cart', () => {
  for (const bad of ['garbage', '{"lines":"x"}', '{"lines":[null,{"id":"abc"},{"id":-1}]}', '[]']) {
    const s = memory();
    s.setItem('rumbo:cart', bad);
    const cart = Cart.create({ storage: s, db: TravelDB });
    assert.doesNotThrow(() => cart.totals(), bad);
    assert.equal(cart.count(), 0, bad);
  }
});

test('the cart remembers which city a shared ticket was added from', () => {
  const seen = new Map();
  let pair = null;
  for (const e of TravelDB.experiences()) {
    if (seen.has(e.id) && seen.get(e.id) !== e.cityId) { pair = [e.id, e.cityId]; break; }
    seen.set(e.id, e.cityId);
  }
  const cart = Cart.create({ storage: memory(), db: TravelDB });
  cart.add(pair[0], { cityId: pair[1] });
  assert.equal(cart.get(pair[0]).experience.cityId, pair[1]);
});

/* ---------------- photos ---------------- */

test('every city has its hero photo', () => {
  for (const c of TravelDB.cities()) {
    assert.ok(fs.existsSync(path.join(root, 'assets', 'img', 'hero', `${c.id}.webp`)), `missing assets/img/hero/${c.id}.webp`);
  }
});
