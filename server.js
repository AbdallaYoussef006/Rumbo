/**
 * server.js — runs Rumbo and keeps every account and its bookings in one JSON file.
 *
 *   node server.js            → http://localhost:3000   (PORT=8080 node server.js for another port)
 *
 * Plain Node (18+), nothing to install. It serves the website files and a small API that the
 * pages use (js/features/accounts.js):
 *
 *   GET  /api/health                                  → { ok, app: "Rumbo" }
 *   POST /api/signup   { name, email, password }      → { user, token, bookings }
 *   POST /api/signin   { email, password }            → { user, token, bookings }
 *   GET  /api/me                       (signed in)    → { user, bookings }
 *   POST /api/bookings { order }       (signed in)    → { ok }
 *   POST /api/signout                  (signed in)    → { ok }
 *   "signed in" = header  Authorization: Bearer <token>
 *   errors: { code } — name · email · password · exists · no-account · wrong-password · signed-out · bad-order · bad-request
 *
 * The data file (data/accounts.json, or RUMBO_DATA=path) looks like:
 *   { "version": 1,
 *     "users":    [ { name, email, salt, hash, createdAt } ],
 *     "bookings": { "<email>": [ order, ... ] },
 *     "sessions": { "<sha-256 of token>": { email, createdAt } } }
 * Passwords are never saved — only a PBKDF2-SHA-256 hash with a random salt. Sign-in tokens are
 * saved hashed too, so the file alone can't be used to sign in. The file is never served to browsers.
 *
 * shortcut: the whole file is kept in memory and rewritten on every change. That is fine for a course
 * project (hundreds of accounts); a real site would use a database. Edit the file only while the server is stopped.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = __dirname;
const ITERATIONS = 100000;
const SESSION_DAYS = 30;
const MAX_BODY = 100 * 1024;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8',
};

/* ---------------- the JSON file ---------------- */
function openStore(file) {
  const empty = () => ({ version: 1, users: [], bookings: {}, sessions: {} });
  let db = empty();
  if (fs.existsSync(file)) {
    const raw = fs.readFileSync(file, 'utf8');
    try { db = { ...empty(), ...JSON.parse(raw) }; }
    catch { throw new Error(`${file} is not valid JSON — fix or move it, then start again (nothing was changed).`); }
  }
  const save = () => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, file);   // write-then-rename: a crash never leaves a half-written file
  };
  return { get db() { return db; }, save };
}

/* ---------------- passwords and tokens ---------------- */
const hashPassword = (password, salt) => new Promise((ok, fail) =>
  crypto.pbkdf2(password, Buffer.from(salt, 'hex'), ITERATIONS, 32, 'sha256', (e, key) => (e ? fail(e) : ok(key.toString('hex')))));
const sameHex = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
const tokenId = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');
const norm = (email) => String(email || '').trim().toLowerCase();
const publicUser = (u) => ({ name: u.name, email: u.email });
const newest = (list) => (list || []).slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

function isOrder(o) {
  return o && typeof o === 'object' && typeof o.id === 'string' && o.id.length > 0 && o.id.length <= 40
    && Array.isArray(o.items) && o.items.length > 0 && o.items.length <= 50 && o.totals && typeof o.totals === 'object'
    && JSON.stringify(o).length <= 20000;
}

/* ---------------- the API ---------------- */
function createApp({ file = process.env.RUMBO_DATA || path.join(ROOT, 'data', 'accounts.json'), root = ROOT } = {}) {
  const store = openStore(file);

  function startSession(email) {
    const token = crypto.randomBytes(24).toString('hex');
    const { sessions } = store.db;
    const cutoff = Date.now() - SESSION_DAYS * 864e5;
    for (const [id, s] of Object.entries(sessions)) if (Date.parse(s.createdAt) < cutoff) delete sessions[id];   // drop old sign-ins
    sessions[tokenId(token)] = { email, createdAt: new Date().toISOString() };
    store.save();
    return token;
  }
  function signedIn(req) {
    const m = /^Bearer ([0-9a-f]{48})$/.exec(req.headers.authorization || '');
    const s = m && store.db.sessions[tokenId(m[1])];
    if (!s || Date.parse(s.createdAt) < Date.now() - SESSION_DAYS * 864e5) return null;
    const user = store.db.users.find((u) => u.email === s.email);
    return user ? { user, id: tokenId(m[1]) } : null;
  }

  const routes = {
    'GET /api/health': () => [200, { ok: true, app: 'Rumbo' }],

    'POST /api/signup': async (body) => {
      const name = String(body.name || '').trim().slice(0, 80), email = norm(body.email), password = String(body.password || '');
      if (!name) return [400, { code: 'name' }];
      if (!EMAIL.test(email) || email.length > 200) return [400, { code: 'email' }];
      if (password.length < 6 || password.length > 200) return [400, { code: 'password' }];
      if (store.db.users.some((u) => u.email === email)) return [409, { code: 'exists' }];
      const salt = crypto.randomBytes(16).toString('hex');
      const user = { name, email, salt, hash: await hashPassword(password, salt), createdAt: new Date().toISOString() };
      if (store.db.users.some((u) => u.email === email)) return [409, { code: 'exists' }];   // same email sent twice at once
      store.db.users.push(user);
      store.db.bookings[email] = store.db.bookings[email] || [];
      return [201, { user: publicUser(user), token: startSession(email), bookings: newest(store.db.bookings[email]) }];
    },

    'POST /api/signin': async (body) => {
      const email = norm(body.email), password = String(body.password || '');
      if (!EMAIL.test(email)) return [400, { code: 'email' }];
      if (!password) return [400, { code: 'password' }];
      const user = store.db.users.find((u) => u.email === email);
      if (!user) return [404, { code: 'no-account' }];
      if (!sameHex(await hashPassword(password, user.salt), user.hash)) return [401, { code: 'wrong-password' }];
      return [200, { user: publicUser(user), token: startSession(email), bookings: newest(store.db.bookings[email]) }];
    },

    'GET /api/me': (body, me) => (me ? [200, { user: publicUser(me.user), bookings: newest(store.db.bookings[me.user.email]) }] : [401, { code: 'signed-out' }]),

    'POST /api/bookings': (body, me) => {
      if (!me) return [401, { code: 'signed-out' }];
      if (!isOrder(body.order)) return [400, { code: 'bad-order' }];
      const email = me.user.email;
      store.db.bookings[email] = [body.order, ...(store.db.bookings[email] || []).filter((o) => o.id !== body.order.id)];
      store.save();
      return [201, { ok: true }];
    },

    'POST /api/signout': (body, me) => {
      if (me) { delete store.db.sessions[me.id]; store.save(); }
      return [200, { ok: true }];
    },
  };

  function readBody(req) {
    return new Promise((ok, fail) => {
      let size = 0; const parts = [];
      req.on('data', (c) => { size += c.length; if (size > MAX_BODY) { fail(new Error('too big')); req.destroy(); } else parts.push(c); });
      req.on('end', () => { try { ok(parts.length ? JSON.parse(Buffer.concat(parts).toString('utf8')) : {}); } catch (e) { fail(e); } });
      req.on('error', fail);
    });
  }
  const send = (res, status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  };

  /* ---------------- website files ---------------- */
  const HIDDEN = /(^|\/)(\.|node_modules\/|tests\/|server\.js$|package(-lock)?\.json$|data\/accounts\.json)/;
  function serveFile(req, res, pathname) {
    let rel;
    try { rel = decodeURIComponent(pathname).replace(/^\/+/, '') || 'index.html'; } catch { res.writeHead(400); return res.end(); }
    if (rel.endsWith('/')) rel += 'index.html';
    const full = path.resolve(root, rel);
    if (!full.startsWith(path.resolve(root) + path.sep) || HIDDEN.test(rel) || rel.includes('\0')) { res.writeHead(404); return res.end('Not found'); }
    fs.stat(full, (e, st) => {
      if (e || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(full).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size });
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(full).pipe(res);
    });
  }

  return http.createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://x');
    if (pathname.startsWith('/api/')) {
      const route = routes[`${req.method} ${pathname}`];
      if (!route) return send(res, 404, { code: 'bad-request' });
      try {
        const body = req.method === 'POST' ? await readBody(req) : {};
        const [status, data] = await route(body && typeof body === 'object' ? body : {}, signedIn(req));
        return send(res, status, data);
      } catch (e) {
        return send(res, 400, { code: 'bad-request' });
      }
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    serveFile(req, res, pathname);
  });
}

module.exports = { createApp };

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  createApp().listen(port, () => {
    console.log(`Rumbo is running → http://localhost:${port}`);
    console.log(`Accounts and bookings are saved in ${path.relative(process.cwd(), process.env.RUMBO_DATA || path.join(ROOT, 'data', 'accounts.json')) || 'data/accounts.json'}`);
  });
}
