/**
 * features/accounts.js — Rumbo accounts: sign up, sign in, sign out, and each account's bookings.
 *
 * Where the data lives:
 *   • With the Rumbo server running (node server.js) — every account and its bookings are saved in
 *     one JSON file on the server, data/accounts.json. Signing in from any browser brings the
 *     account's old bookings back.
 *   • Without it (e.g. the GitHub Pages copy, which can only serve files) — the same data is kept
 *     in this browser instead (localStorage "rumbo:accounts"), so the site still works.
 * The pages don't need to know which one is used.
 *
 * Passwords are never saved — only a PBKDF2-SHA-256 hash of the password with a random salt.
 *
 *   await Accounts.signUp({ name, email, password })          → { ok, user } | { ok: false, code }
 *   await Accounts.signIn({ email, password, remember })      → { ok, user } | { ok: false, code }
 *   Accounts.signOut()
 *   Accounts.current()                                        → { name, email } or null
 *   Accounts.bookings()                                       → the signed-in account's bookings, newest first
 *   await Accounts.addBooking(order)                          → { ok } | { ok: false, code }
 *   await Accounts.sync()                                     → fetches the latest bookings from the server
 *   error codes: name · email · password · exists · no-account · wrong-password · crypto · signed-out · server
 *
 * Who is signed in is kept under "rumbo:user" ({ name, email, token? }): in localStorage with
 * "Remember me", otherwise in sessionStorage (forgotten when the browser closes). With the server, a
 * copy of the bookings is kept next to it ("rumbo:my-bookings") so pages can show them at once.
 * Fires an "accounts-changed" event on window after sign in / sign out / new bookings.
 */
(function (global) {
  const KEY = 'rumbo:accounts';
  const SESSION = 'rumbo:user';
  const CACHE = 'rumbo:my-bookings';
  const OLD_ORDERS = 'rumbo:orders';   // bookings made before accounts existed
  const ITERATIONS = 100000;
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function create({ storage = global.localStorage, session = global.sessionStorage, crypto = global.crypto, notify = true,
    fetch = global.fetch ? global.fetch.bind(global) : null, api = '' } = {}) {
    const get = (s, k) => { try { return s ? JSON.parse(s.getItem(k)) : null; } catch { return null; } };
    const set = (s, k, v) => { try { if (s) s.setItem(k, JSON.stringify(v)); } catch { /* full or private mode */ } };
    const del = (s, k) => { try { if (s) s.removeItem(k); } catch { /* ignore */ } };
    const norm = (email) => String(email || '').trim().toLowerCase();
    const changed = () => { if (notify && global.dispatchEvent && global.CustomEvent) global.dispatchEvent(new CustomEvent('accounts-changed')); };
    const isOrder = (o) => o && typeof o.id === 'string' && Array.isArray(o.items) && o.totals;
    const newest = (list) => list.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

    /* ================= the server (data/accounts.json) ================= */
    let online = null;
    // is the Rumbo server there? asked once per page
    function hasServer() {
      if (!online) {
        online = !fetch ? Promise.resolve(false) : Promise.race([
          fetch(`${api}api/health`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((d) => !!(d && d.app === 'Rumbo')),
          new Promise((ok) => { const t = setTimeout(() => ok(false), 3000); if (t && t.unref) t.unref(); }),
        ]).catch(() => false);
      }
      return online;
    }
    async function call(method, route, body, token) {
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      let r;
      try { r = await fetch(`${api}api/${route}`, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }); }
      catch { return { ok: false, status: 0, data: { code: 'server' } }; }
      const data = await r.json().catch(() => ({ code: 'server' }));
      return { ok: r.ok, status: r.status, data };
    }

    const who = () => { const w = get(session, SESSION) || get(storage, SESSION); return w && typeof w.email === 'string' ? w : null; };
    const where = () => (get(session, SESSION) ? session : storage);
    const cache = () => (Array.isArray(get(where(), CACHE)) ? get(where(), CACHE).filter(isOrder) : []);

    function startSession(user, remember, extra = {}) {
      clearSession();
      const s = remember ? storage : session;
      set(s, SESSION, { name: user.name, email: user.email, ...extra });
      if (extra.token) set(s, CACHE, []);
      return { name: user.name, email: user.email };
    }
    function clearSession() { for (const s of [storage, session]) { del(s, SESSION); del(s, CACHE); } }

    async function serverSignIn(route, body, remember) {
      const r = await call('POST', route, body);
      if (!r.ok) return { ok: false, code: r.data.code || 'server' };
      const user = startSession(r.data.user, remember, { token: r.data.token });
      set(where(), CACHE, Array.isArray(r.data.bookings) ? r.data.bookings : []);
      await moveOldOrders();
      changed();
      return { ok: true, user };
    }

    // send bookings the server hasn't confirmed yet (saved with pending: true)
    async function sendPending(token) {
      let list = cache(), sent = false;
      for (const o of list.filter((x) => x.pending)) {
        const { pending, ...order } = o;
        const r = await call('POST', 'bookings', { order }, token);
        if (r.status === 401) return 'signed-out';
        if (r.ok) { list = list.map((x) => (x.id === o.id ? order : x)); sent = true; }
      }
      if (sent) set(where(), CACHE, list);
      return 'ok';
    }

    /* ================= this browser only (no server) ================= */
    const isUser = (u) => u && typeof u.email === 'string' && typeof u.salt === 'string' && typeof u.hash === 'string';
    function load() {
      const s = get(storage, KEY) || {};
      const bookings = {};
      if (s.bookings && typeof s.bookings === 'object') {
        for (const [email, list] of Object.entries(s.bookings)) if (Array.isArray(list)) bookings[email] = list.filter(isOrder);
      }
      return { version: 1, users: Array.isArray(s.users) ? s.users.filter(isUser) : [], bookings };
    }
    const save = (db) => set(storage, KEY, db);
    const findUser = (db, email) => db.users.find((u) => u.email === norm(email));

    const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
    const unhex = (h) => new Uint8Array((h.match(/../g) || []).map((x) => parseInt(x, 16)));
    const canHash = () => !!(crypto && crypto.subtle && crypto.getRandomValues);
    async function hash(password, saltHex) {
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(saltHex), iterations: ITERATIONS }, key, 256);
      return hex(bits);
    }
    const sameText = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

    // bookings made in this browser before accounts existed go to the first account that signs in
    async function moveOldOrders() {
      const old = get(storage, OLD_ORDERS);
      if (!Array.isArray(old) || !old.length) return;
      del(storage, OLD_ORDERS);
      for (const o of old.filter(isOrder)) await Accounts.addBooking(o, { quiet: true });
    }

    /* ================= what the pages use ================= */
    const Accounts = {
      async signUp({ name, email, password, remember = true } = {}) {
        name = String(name || '').trim();
        email = norm(email);
        if (!name) return { ok: false, code: 'name' };
        if (!EMAIL.test(email)) return { ok: false, code: 'email' };
        if (String(password || '').length < 6) return { ok: false, code: 'password' };
        if (await hasServer()) return serverSignIn('signup', { name, email, password }, remember);

        if (!canHash()) return { ok: false, code: 'crypto' };
        const db = load();
        if (findUser(db, email)) return { ok: false, code: 'exists' };
        const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
        const user = { name: name.slice(0, 80), email, salt, hash: await hash(String(password), salt), createdAt: new Date().toISOString() };
        db.users.push(user);
        save(db);
        const me = startSession(user, remember);
        await moveOldOrders();
        changed();
        return { ok: true, user: me };
      },

      async signIn({ email, password, remember = true } = {}) {
        email = norm(email);
        if (!EMAIL.test(email)) return { ok: false, code: 'email' };
        if (!password) return { ok: false, code: 'password' };
        if (await hasServer()) return serverSignIn('signin', { email, password }, remember);

        if (!canHash()) return { ok: false, code: 'crypto' };
        const user = findUser(load(), email);
        if (!user) return { ok: false, code: 'no-account' };
        if (!sameText(await hash(String(password), user.salt), user.hash)) return { ok: false, code: 'wrong-password' };
        const me = startSession(user, remember);
        await moveOldOrders();
        changed();
        return { ok: true, user: me };
      },

      signOut() {
        const w = who();
        if (w && w.token && fetch) call('POST', 'signout', null, w.token).catch(() => {});
        clearSession();
        changed();
      },

      current() {
        const w = who();
        if (!w) return null;
        if (w.token) return { name: w.name, email: w.email };
        const u = findUser(load(), w.email);
        if (!u) { clearSession(); return null; }   // e.g. an old sign-in with no account behind it
        return { name: u.name, email: u.email };
      },

      bookings() {
        const w = who();
        if (!w) return [];
        if (w.token) return newest(cache()).map(({ pending, ...o }) => o);
        return newest(load().bookings[norm(w.email)] || []);
      },

      async addBooking(order, { quiet = false } = {}) {
        const w = who();
        if (!w || !Accounts.current()) return { ok: false, code: 'signed-out' };
        if (!isOrder(order)) return { ok: false, code: 'bad-order' };
        if (w.token) {
          // shown at once, sent to the server, and sent again later if the server didn't get it
          set(where(), CACHE, [{ ...order, pending: true }, ...cache().filter((o) => o.id !== order.id)]);
          if (!quiet) changed();
          const r = await sendPending(w.token);
          if (r === 'signed-out') { Accounts.signOut(); return { ok: false, code: 'signed-out' }; }
          const saved = !cache().some((o) => o.id === order.id && o.pending);
          return saved ? { ok: true } : { ok: false, code: 'server' };
        }
        const db = load();
        const email = norm(w.email);
        db.bookings[email] = [order, ...(db.bookings[email] || []).filter((o) => o.id !== order.id)];
        save(db);
        if (!quiet) changed();
        return { ok: true };
      },

      async sync() {
        const w = who();
        if (!w || !w.token) return { ok: true };
        if (await sendPending(w.token) === 'signed-out') { Accounts.signOut(); return { ok: false, code: 'signed-out' }; }
        const r = await call('GET', 'me', null, w.token);
        if (r.status === 401) { Accounts.signOut(); return { ok: false, code: 'signed-out' }; }
        if (!r.ok) return { ok: false, code: 'server' };
        const unsent = cache().filter((o) => o.pending);
        const ids = new Set(unsent.map((o) => o.id));
        set(where(), CACHE, [...unsent, ...(r.data.bookings || []).filter((o) => !ids.has(o.id))]);
        set(where(), SESSION, { ...w, name: r.data.user.name });
        changed();
        return { ok: true };
      },

      hasServer,
    };
    return Accounts;
  }

  const Accounts = create();
  Accounts.create = create;   // tests make their own with in-memory storage
  global.Accounts = Accounts;
  if (typeof module !== 'undefined' && module.exports) module.exports = Accounts;
})(typeof window !== 'undefined' ? window : globalThis);
