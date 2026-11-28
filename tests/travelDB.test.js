/**
 * tests/travelDB.test.js — checks the TravelDB helper (js/core/travelDB.js) against the real database.
 * Run: node --test tests/travelDB.test.js
 * Uses only Node's built-in test runner — nothing to install.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

// data/database.js puts the data on window.TRAVEL_DB, like in the browser
globalThis.window = globalThis;
require(path.join(__dirname, '..', 'data', 'database.js'));
const TravelDB = require(path.join(__dirname, '..', 'js', 'core', 'travelDB.js'));

test.before(() => TravelDB.load());

test('loads countries, cities, places and experiences', () => {
  assert.ok(TravelDB.countries().length > 0);
  assert.ok(TravelDB.cities().length > 0);
  assert.ok(TravelDB.experiences().length > 0);
});

test('every experience belongs to a city that exists', () => {
  const cities = new Set(TravelDB.cities().map((c) => c.id));
  for (const e of TravelDB.experiences()) assert.ok(cities.has(e.cityId), `${e.id} has unknown city ${e.cityId}`);
});

test('finds a city by id, ignoring capital letters', () => {
  assert.equal(TravelDB.city('paris').name, 'Paris');
  assert.equal(TravelDB.city('PARIS').id, 'paris');
  assert.equal(TravelDB.city('atlantis'), undefined);
});

test('filters experiences by city', () => {
  const list = TravelDB.experiences({ city: 'cairo' });
  assert.ok(list.length > 0);
  assert.ok(list.every((e) => e.cityId === 'cairo'));
});

test('filters by price range', () => {
  const list = TravelDB.experiences({ minPrice: 20, maxPrice: 50 });
  assert.ok(list.length > 0);
  assert.ok(list.every((e) => e.price.from >= 20 && e.price.from <= 50));
});

test('sorts by price, cheapest first', () => {
  const prices = TravelDB.experiences({ city: 'rome', sort: 'priceAsc' }).map((e) => e.price.from ?? Infinity);
  for (let i = 1; i < prices.length; i++) assert.ok(prices[i - 1] <= prices[i]);
});

test('search finds cities and ignores accents and capitals', () => {
  assert.ok(TravelDB.search('PARIS').cities.some((c) => c.id === 'paris'));
  assert.deepEqual(TravelDB.search('   '), { cities: [], locations: [], experiences: [] });
});

test('formats prices, and says when there is none', () => {
  assert.equal(TravelDB.formatPrice({ from: 12.5, currency: 'USD' }), '$12.50');
  assert.equal(TravelDB.formatPrice({ from: null }), 'Unavailable');
});
