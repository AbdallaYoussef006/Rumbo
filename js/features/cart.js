/**
 * features/cart.js — the shopping cart (everything a cart can do).
 *
 *   Cart.add(id, { qty, date })     add an experience (adds to the quantity if it is already there);
 *                                   a new line starts with the travelers and date from the home search bar
 *   Cart.remove(id)                 remove one line            Cart.clear()   empty the cart
 *   Cart.setQty(id, n)              set guests / tickets       Cart.increment(id) · Cart.decrement(id)
 *   Cart.setDate(id, 'YYYY-MM-DD')  choose the travel date
 *   Cart.has(id) · Cart.get(id) · Cart.items() · Cart.count() · Cart.quantity() · Cart.isEmpty()
 *   Cart.totals()                   { lines, quantity, subtotal, savings, discount, total, promo }
 *   Cart.lineTotal(id)              price of one line
 *   Cart.byCity()                   lines grouped by city (with a subtotal for each)
 *   Cart.applyPromo(code) · Cart.removePromo()
 *   Cart.saveForLater(id)           move a line to the favourites (My trip)
 *   Cart.moveFromFavorites(id)      move a favourite into the cart
 *   Cart.undo()                     bring back the last removed line / cleared cart
 *   Cart.validate()                 list of problems that block checkout
 *   Cart.checkout({ name, email, record })  turn the cart into an order and empty it
 *                                   (record(order): save it somewhere else — the cart page gives it to the signed-in account)
 *   Cart.orders() · Cart.order(id)  past orders
 *   Cart.on(fn)                     listen for changes (also fires the "cart-changed" DOM event)
 *
 * Saved in this browser (localStorage "rumbo:cart" and "rumbo:orders").
 * Prices are in USD (like the database) — show them with App.money(). Per-person
 * experiences are multiplied by the quantity; per-group ones are a flat price.
 * Any button with data-cart-add="<experience id>" adds to the cart; an element with
 * id="cart-count" always shows how many lines are in the cart.
 *
 * Works in the browser and in Node: Cart.create({ storage, db, today }) makes an
 * independent cart (used for testing). Needs core/travelDB.js loaded first.
 */
(function (global) {
  const MAX_QTY = 20;
  const KEYS = { cart: 'rumbo:cart', orders: 'rumbo:orders', favorites: 'rumbo:favorites', tripSearch: 'rumbo:trip-search' };

  /** Promo codes. type "percent" takes a % off the subtotal, "fixed" takes a USD amount off. */
  const PROMOS = {
    RUMBO10: { type: 'percent', value: 10, label: '10% off' },
    WELCOME5: { type: 'fixed', value: 5, label: '$5 off' },
    TRIP20: { type: 'percent', value: 20, label: '20% off', minSubtotal: 200 },
  };

  const cents = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
  const memoryStorage = () => {
    const m = new Map();
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  };

  function create({ storage, db, today } = {}) {
    const store = storage || (typeof localStorage !== 'undefined' ? localStorage : memoryStorage());
    const DB = () => db || global.TravelDB;
    const todayISO = () => (today ? today() : new Date().toISOString().slice(0, 10));
    const listeners = [];
    let undoSnapshot = null;

    /* ---------- storage ---------- */
    const read = (key, fallback) => {
      try { return JSON.parse(store.getItem(key)) ?? fallback; } catch { return fallback; }
    };
    const write = (key, value) => { try { store.setItem(key, JSON.stringify(value)); } catch { /* private mode: ignore */ } };

    const state = () => {
      const s = read(KEYS.cart, {}) || {};
      // keep only well-formed lines, so broken saved data can't break the page
      const lines = Array.isArray(s.lines) ? s.lines.filter((l) => l && Number.isInteger(Number(l.id)) && Number(l.id) > 0)
        .map((l) => ({ ...l, id: Number(l.id), qty: clampQty(l.qty) })) : [];
      return { lines, promo: typeof s.promo === 'string' ? s.promo : null };
    };
    const favList = () => { const f = read(KEYS.favorites, []); return Array.isArray(f) ? f.map(Number).filter((n) => n > 0) : []; };
    const save = (s, detail) => {
      write(KEYS.cart, s);
      const info = { ...detail, count: s.lines.length };
      listeners.forEach((fn) => { try { fn(info); } catch { /* a bad listener must not break the cart */ } });
      if (typeof document !== 'undefined' && typeof CustomEvent !== 'undefined') {
        document.dispatchEvent(new CustomEvent('cart-changed', { detail: info }));
      }
    };

    const clampQty = (n) => Math.min(MAX_QTY, Math.max(1, Math.floor(Number(n) || 1)));
    // cityId: the same ticket id can exist in two cities (e.g. Dubai and Abu Dhabi) — prefer the one it was added from
    const exp = (id, cityId) => { const d = DB(); return d && d.experience ? d.experience(id, cityId) : null; };

    /* ---------- pricing ---------- */
    function priceLine(line) {
      const e = exp(line.id, line.cityId);
      if (!e) return { ...line, experience: null, available: false, unit: 0, original: 0, total: 0, savings: 0 };
      const p = e.price || {};
      const available = p.from != null;
      const multiplier = p.type === 'PER_GROUP' ? 1 : line.qty;
      const unit = available ? p.from : 0;
      const original = available ? (p.original ?? p.from) : 0;
      return {
        ...line, experience: e, available,
        perGroup: p.type === 'PER_GROUP',
        unit, original,
        total: cents(unit * multiplier),
        savings: cents(Math.max(0, original - unit) * multiplier),
      };
    }

    function promoDiscount(promo, subtotal) {
      const def = promo && PROMOS[promo];
      if (!def || subtotal <= 0) return 0;
      if (def.minSubtotal && subtotal < def.minSubtotal) return 0;
      const raw = def.type === 'percent' ? (subtotal * def.value) / 100 : def.value;
      return cents(Math.min(raw, subtotal));
    }

    /* ---------- the cart ---------- */
    const Cart = {
      MAX_QTY, PROMOS,

      /** Raw saved lines: [{ id, qty, date, addedAt, cityId }] */
      all() { return state().lines; },

      /** Lines with the experience and prices filled in. */
      items() { return state().lines.map(priceLine); },

      get(id) { const l = state().lines.find((x) => x.id === Number(id)); return l ? priceLine(l) : null; },
      has(id) { return state().lines.some((x) => x.id === Number(id)); },
      count() { return state().lines.length; },
      quantity() { return state().lines.reduce((s, l) => s + l.qty, 0); },
      isEmpty() { return state().lines.length === 0; },

      add(id, { qty, date, cityId = null } = {}) {
        id = Number(id);
        const found = exp(id, cityId);
        if (!found) return { ok: false, error: 'Experience not found' };
        if (date != null && !Cart._dateOk(date)) return { ok: false, error: 'Choose a date that is today or later' };
        const s = state();
        const line = s.lines.find((x) => x.id === id);
        if (line) {
          line.qty = clampQty(line.qty + clampQty(qty ?? 1));
          if (date) line.date = date;
        } else {
          // a new line starts with the travelers and date chosen in the home page search bar
          const trip = read(KEYS.tripSearch, {}) || {};
          const guests = qty ?? (Number(trip.guests) || 1);
          const when = date ?? (typeof trip.date === 'string' && Cart._dateOk(trip.date) ? trip.date : null);
          s.lines.push({ id, qty: clampQty(guests), date: when || null, addedAt: Date.now(), cityId: found.cityId });
        }
        save(s, { action: 'add', id });
        return { ok: true, line: Cart.get(id) };
      },

      remove(id) {
        id = Number(id);
        const s = state();
        const line = s.lines.find((x) => x.id === id);
        if (!line) return false;
        undoSnapshot = { lines: [{ ...line }], index: s.lines.indexOf(line), promo: null };
        s.lines = s.lines.filter((x) => x.id !== id);
        if (!s.lines.length) s.promo = null;
        save(s, { action: 'remove', id });
        return true;
      },

      clear() {
        const s = state();
        if (!s.lines.length) return false;
        undoSnapshot = { lines: s.lines.map((l) => ({ ...l })), index: 0, promo: s.promo, all: true };
        save({ lines: [], promo: null }, { action: 'clear' });
        return true;
      },

      setQty(id, qty) {
        id = Number(id);
        if (Number(qty) < 1) return Cart.remove(id);
        const s = state();
        const line = s.lines.find((x) => x.id === id);
        if (!line) return false;
        line.qty = clampQty(qty);
        save(s, { action: 'qty', id });
        return true;
      },
      increment(id) { const l = state().lines.find((x) => x.id === Number(id)); return l ? Cart.setQty(id, l.qty + 1) : false; },
      decrement(id) { const l = state().lines.find((x) => x.id === Number(id)); return l ? Cart.setQty(id, l.qty - 1) : false; },

      setDate(id, date) {
        id = Number(id);
        const s = state();
        const line = s.lines.find((x) => x.id === id);
        if (!line) return false;
        if (date !== null && !Cart._dateOk(date)) return false;
        line.date = date;
        save(s, { action: 'date', id });
        return true;
      },

      _dateOk(date) { return isDate(date) && date >= todayISO(); },

      undo() {
        if (!undoSnapshot) return false;
        const s = state();
        const snap = undoSnapshot;
        undoSnapshot = null;
        snap.lines.forEach((l, i) => {
          if (!s.lines.some((x) => x.id === l.id)) s.lines.splice(Math.min(snap.index + i, s.lines.length), 0, l);
        });
        if (snap.all && snap.promo && !s.promo) s.promo = snap.promo;
        save(s, { action: 'undo' });
        return true;
      },

      /* ---------- money ---------- */
      lineTotal(id) { const l = Cart.get(id); return l ? l.total : 0; },

      totals() {
        const s = state();
        const lines = s.lines.map(priceLine);
        const subtotal = cents(lines.reduce((t, l) => t + l.total, 0));
        const savings = cents(lines.reduce((t, l) => t + l.savings, 0));
        const discount = promoDiscount(s.promo, subtotal);
        return {
          lines: lines.length,
          quantity: lines.reduce((t, l) => t + l.qty, 0),
          subtotal, savings, discount,
          total: cents(subtotal - discount),
          promo: s.promo,
        };
      },

      byCity() {
        const groups = new Map();
        Cart.items().forEach((l) => {
          const cityId = l.experience ? l.experience.cityId : 'unknown';
          if (!groups.has(cityId)) {
            const city = DB() && DB().city ? DB().city(cityId) : null;
            groups.set(cityId, { cityId, city: city ? city.name : cityId, items: [], subtotal: 0 });
          }
          const g = groups.get(cityId);
          g.items.push(l);
          g.subtotal = cents(g.subtotal + l.total);
        });
        return [...groups.values()];
      },

      /* ---------- promo codes ---------- */
      applyPromo(code) {
        const key = String(code || '').trim().toUpperCase();
        const def = PROMOS[key];
        if (!def) return { ok: false, error: 'That code is not valid' };
        const s = state();
        const { subtotal } = Cart.totals();
        if (!s.lines.length) return { ok: false, error: 'Add something to the cart first' };
        if (def.minSubtotal && subtotal < def.minSubtotal) {
          return { ok: false, error: `This code needs a cart of at least $${def.minSubtotal}` };
        }
        s.promo = key;
        save(s, { action: 'promo' });
        return { ok: true, code: key, label: def.label, discount: Cart.totals().discount };
      },
      removePromo() {
        const s = state();
        if (!s.promo) return false;
        s.promo = null;
        save(s, { action: 'promo' });
        return true;
      },

      /* ---------- favourites (My trip) ---------- */
      saveForLater(id) {
        id = Number(id);
        if (!Cart.has(id)) return false;
        const favs = favList();
        const line = state().lines.find((x) => x.id === id);
        if (!favs.includes(id)) write(KEYS.favorites, [...favs, id]);
        if (line && line.cityId) { const m = read('rumbo:fav-cities', {}) || {}; m[id] = line.cityId; write('rumbo:fav-cities', m); }
        Cart.remove(id);
        if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('favorites-changed', { detail: { id, on: true } }));
        return true;
      },
      moveFromFavorites(id, opts) {
        id = Number(id);
        const favs = favList();
        if (!favs.includes(id)) return { ok: false, error: 'Not in your favourites' };
        const m = read('rumbo:fav-cities', {}) || {};
        const r = Cart.add(id, { cityId: m[id] || null, ...opts });
        if (r.ok) {
          write(KEYS.favorites, favs.filter((x) => x !== id));
          if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('favorites-changed', { detail: { id, on: false } }));
        }
        return r;
      },

      /* ---------- checkout ---------- */
      /** Problems that block checkout. Empty list = ready. */
      validate() {
        const problems = [];
        const items = Cart.items();
        if (!items.length) problems.push({ code: 'empty', message: 'Your cart is empty' });
        items.forEach((l) => {
          const name = l.experience ? l.experience.name : `Experience #${l.id}`;
          if (!l.experience) problems.push({ code: 'missing', id: l.id, message: `${name} is no longer available` });
          else if (!l.available) problems.push({ code: 'no-price', id: l.id, message: `${name} has no price right now` });
          if (!l.date) problems.push({ code: 'no-date', id: l.id, message: `Choose a date for ${name}` });
          else if (l.date < todayISO()) problems.push({ code: 'past-date', id: l.id, message: `The date for ${name} has passed` });
        });
        return problems;
      },

      checkout({ name = '', email = '', record = null } = {}) {
        const problems = Cart.validate();
        if (!String(name).trim()) problems.push({ code: 'no-name', message: 'Enter your name' });
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(email).trim())) problems.push({ code: 'bad-email', message: 'Enter a valid email' });
        if (problems.length) return { ok: false, problems };

        const t = Cart.totals();
        const order = {
          id: 'RB-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(),
          createdAt: new Date().toISOString(),
          customer: { name: String(name).trim(), email: String(email).trim() },
          items: Cart.items().map((l) => ({
            id: l.id, name: l.experience.name, cityId: l.experience.cityId,
            qty: l.qty, date: l.date, unit: l.unit, perGroup: l.perGroup, total: l.total,
          })),
          totals: { subtotal: t.subtotal, savings: t.savings, discount: t.discount, total: t.total, promo: t.promo },
        };
        if (typeof record === 'function') record(order); else write(KEYS.orders, [order, ...Cart.orders()]);
        undoSnapshot = null;
        save({ lines: [], promo: null }, { action: 'checkout', orderId: order.id });
        return { ok: true, order };
      },

      orders() { const o = read(KEYS.orders, []); return Array.isArray(o) ? o.filter((x) => x && x.id && Array.isArray(x.items) && x.totals) : []; },
      order(orderId) { return Cart.orders().find((o) => o.id === orderId) || null; },

      /* ---------- events ---------- */
      on(fn) { listeners.push(fn); return () => { const i = listeners.indexOf(fn); if (i > -1) listeners.splice(i, 1); }; },
    };

    return Cart;
  }

  const Cart = create();
  Cart.create = create;
  global.Cart = Cart;
  if (typeof module !== 'undefined') module.exports = Cart;

  /* ---------- page wiring (browser only) ---------- */
  if (typeof document === 'undefined') return;

  function updateCount() {
    const el = document.getElementById('cart-count');
    if (el) el.textContent = Cart.count();
  }
  Cart.updateCount = updateCount;
  Cart.on(updateCount);
  document.addEventListener('DOMContentLoaded', updateCount);

  // every button with data-cart-add="<experience id>"
  document.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-cart-add]');
    if (!btn) return;
    ev.preventDefault(); ev.stopPropagation();
    const host = btn.closest('[data-city]');
    const r = Cart.add(btn.dataset.cartAdd, { qty: btn.dataset.qty, date: btn.dataset.date || null, cityId: btn.dataset.city || (host && host.dataset.city) || null });
    btn.classList.toggle('in-cart', r.ok);
    if (r.ok && btn.classList.contains('card-cart')) btn.textContent = global.App && App.t ? App.t('inCart') : 'In cart ✓';
  });

  if (global.App) global.App.cart = Cart;
})(typeof window !== 'undefined' ? window : globalThis);
