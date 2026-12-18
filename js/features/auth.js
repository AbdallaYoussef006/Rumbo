/**
 * features/auth.js — Rumbo "Sign In / Sign Up" popup.
 * Opens over the splash screen from the Login / Sign up buttons (or index.html#login / #signup).
 * Accounts are handled by js/features/accounts.js — saved in data/accounts.json by the Rumbo
 * server (node server.js), or in this browser when the site runs without it. Sign up, sign in (with "Remember me").
 * After signing in it goes to ?next= (e.g. index.html?next=cart.html#login) or the home page.
 */
(function () {
  let mode = 'signin';
  let lastFocus = null;
  // texts in the chosen language (js/core/locale.js); English if that file isn't loaded
  const T = (key, fallback) => (window.Locale ? Locale.t(key) : fallback);

  const ICON = {
    at: '<svg height="20" viewBox="0 0 32 32" width="20" aria-hidden="true"><path d="m30.853 13.87a15 15 0 0 0 -29.729 4.082 15.1 15.1 0 0 0 12.876 12.918 15.6 15.6 0 0 0 2.016.13 14.85 14.85 0 0 0 7.715-2.145 1 1 0 1 0 -1.031-1.711 13.007 13.007 0 1 1 5.458-6.529 2.149 2.149 0 0 1 -4.158-.759v-10.856a1 1 0 0 0 -2 0v1.726a8 8 0 1 0 .2 10.325 4.135 4.135 0 0 0 7.83.274 15.2 15.2 0 0 0 .823-7.455zm-14.853 8.13a6 6 0 1 1 6-6 6.006 6.006 0 0 1 -6 6z"/></svg>',
    lock: '<svg height="20" viewBox="-64 0 512 512" width="20" aria-hidden="true"><path d="m336 512h-288c-26.453125 0-48-21.523438-48-48v-224c0-26.476562 21.546875-48 48-48h288c26.453125 0 48 21.523438 48 48v224c0 26.476562-21.546875 48-48 48zm-288-288c-8.8125 0-16 7.167969-16 16v224c0 8.832031 7.1875 16 16 16h288c8.8125 0 16-7.167969 16-16v-224c0-8.832031-7.1875-16-16-16zm0 0"/><path d="m304 224c-8.832031 0-16-7.167969-16-16v-80c0-52.929688-43.070312-96-96-96s-96 43.070312-96 96v80c0 8.832031-7.167969 16-16 16s-16-7.167969-16-16v-80c0-70.59375 57.40625-128 128-128s128 57.40625 128 128v80c0 8.832031-7.167969 16-16 16zm0 0"/></svg>',
    user: '<svg height="20" viewBox="0 0 24 24" width="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>',
    eye: '<svg viewBox="0 0 576 512" aria-hidden="true"><path fill="currentColor" d="M288 32c-80.8 0-145.5 36.8-192.6 80.6C48.6 156 17.3 208 2.5 243.7c-3.3 7.9-3.3 16.7 0 24.6C17.3 304 48.6 356 95.4 399.4 142.5 443.2 207.2 480 288 480s145.5-36.8 192.6-80.6c46.8-43.5 78.1-95.4 93-131.1 3.3-7.9 3.3-16.7 0-24.6-14.9-35.7-46.2-87.7-93-131.1C433.5 68.8 368.8 32 288 32zM144 256a144 144 0 1 1 288 0 144 144 0 1 1-288 0zm144-64a64 64 0 1 1-64 64c0-1.6.1-3.2.2-4.8a48 48 0 0 0 59.6-59.6c1.5-.1 3.1-.2 4.6-.2z"/></svg>',
    eyeOff: '<svg viewBox="0 0 640 512" aria-hidden="true"><path fill="currentColor" d="M38.8 5.1C28.4-3.1 13.3-1.2 5.1 9.2S-1.2 34.7 9.2 42.9l592 464c10.4 8.2 25.5 6.3 33.7-4.1s6.3-25.5-4.1-33.7L525.6 386.7c39.6-40.6 66.4-86.1 79.9-118.4 3.3-7.9 3.3-16.7 0-24.6-14.9-35.7-46.2-87.7-93-131.1C465.5 68.8 400.8 32 320 32c-68.2 0-125 26.3-169.3 60.8L38.8 5.1zm151 118.3C226 97.7 269.5 80 320 80c65.2 0 118.8 29.6 159.9 67.7C518.4 183.5 545 226 558.6 256c-12.6 28-36.6 66.8-70.9 100.9l-53.8-42.2c9.1-17.6 14.2-37.5 14.2-58.7 0-70.7-57.3-128-128-128-32.2 0-61.7 11.9-84.2 31.5l-46.1-36.1zM394.9 284.2l-81.5-63.9c4.2-8.5 6.6-18.2 6.6-28.3 0-5.5-.7-10.9-2-16 .7 0 1.3 0 2 0 44.2 0 80 35.8 80 80 0 9.9-1.8 19.4-5.1 28.2zm9.4 130.3C378.8 425.4 350.7 432 320 432c-65.2 0-118.8-29.6-159.9-67.7C121.6 328.5 95 286 81.4 256c8.3-18.4 21.5-41.5 39.4-64.8L83.1 161.5C60.3 191.2 44 220.8 34.5 243.7c-3.3 7.9-3.3 16.7 0 24.6 14.9 35.7 46.2 87.7 93 131.1C174.5 443.2 239.2 480 320 480c47.8 0 89.9-12.9 126.2-32.5l-41.9-33z"/></svg>',
    close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  };

  /* ---------------- markup ---------------- */
  const overlay = document.createElement('div');
  overlay.className = 'auth-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = `
    <form class="form" id="auth-form" role="dialog" aria-modal="true" aria-labelledby="auth-title" novalidate>
      <div class="auth-head">
        <img src="assets/logo/rumbo-logo-blue-framed.png" alt="Rumbo — Travel &amp; Tours">
        <button type="button" class="auth-close" id="auth-close" aria-label="${T('close', 'Close')}">${ICON.close}</button>
      </div>
      <h2 class="auth-title" id="auth-title"></h2>
      <p class="auth-sub" id="auth-sub"></p>

      <div class="flex-column" data-only="signup"><label for="auth-name">${T('auName', 'Full name')}</label></div>
      <div class="inputForm" data-only="signup">${ICON.user}<input id="auth-name" type="text" class="input" placeholder="${T('auPhName', 'Enter your name')}" autocomplete="name"></div>

      <div class="flex-column"><label for="auth-email">${T('auEmail', 'Email')}</label></div>
      <div class="inputForm">${ICON.at}<input id="auth-email" type="email" class="input" placeholder="${T('auPhEmail', 'Enter your email')}" autocomplete="email"></div>

      <div class="flex-column"><label for="auth-pass">${T('auPass', 'Password')}</label></div>
      <div class="inputForm">${ICON.lock}<input id="auth-pass" type="password" class="input" placeholder="${T('auPhPass', 'Enter your password')}" autocomplete="current-password">
        <button type="button" class="eye" id="auth-eye" aria-label="${T('auShowPass', 'Show password')}">${ICON.eye}</button></div>

      <div class="flex-row" data-only="signin">
        <div><label><input type="checkbox" id="auth-remember" checked> ${T('auRemember', 'Remember me')}</label></div>
      </div>

      <button class="button-submit" id="auth-submit" type="submit"></button>
      <p class="p"><span id="auth-switch-text"></span> <button type="button" class="span" id="auth-switch"></button></p>
      <div class="auth-status" id="auth-status" role="status" aria-live="polite"></div>
    </form>`;
  document.body.appendChild(overlay);
  const $ = (id) => document.getElementById(id);

  /* ---------------- open / close / switch ---------------- */
  function setMode(m) {
    mode = m === 'signup' ? 'signup' : 'signin';
    overlay.querySelectorAll('[data-only]').forEach((el) => { el.style.display = el.dataset.only === mode ? '' : 'none'; });
    $('auth-title').textContent = mode === 'signin' ? T('auWelcome', 'Welcome back') : T('auCreate', 'Create your account');
    $('auth-sub').textContent = mode === 'signin' ? T('auWelcomeP', 'Sign in to see your saved trips and plans.') : T('auCreateP', 'Save trips and plans across all your devices.');
    $('auth-submit').textContent = mode === 'signin' ? T('auSignIn', 'Sign In') : T('auSignUp', 'Sign Up');
    $('auth-switch-text').textContent = mode === 'signin' ? T('auNoAcc', "Don't have an account?") : T('auHaveAcc', 'Already have an account?');
    $('auth-switch').textContent = mode === 'signin' ? T('auSignUp', 'Sign Up') : T('auSignIn', 'Sign In');
    $('auth-pass').autocomplete = mode === 'signin' ? 'current-password' : 'new-password';
    status('');
    overlay.querySelectorAll('.inputForm').forEach((f) => f.classList.remove('invalid'));
  }
  function open(m) {
    setMode(m);
    lastFocus = document.activeElement;
    overlay.classList.add('open'); overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => (mode === 'signup' ? $('auth-name') : $('auth-email')).focus(), 60);
    if (location.hash !== '#' + (mode === 'signup' ? 'signup' : 'login')) history.replaceState(null, '', '#' + (mode === 'signup' ? 'signup' : 'login'));
  }
  function close() {
    overlay.classList.remove('open'); overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    history.replaceState(null, '', location.pathname + location.search);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  $('auth-close').addEventListener('click', close);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  document.addEventListener('keydown', (e) => {
    if (!overlay.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {   // keep keyboard focus inside the popup
      const f = [...overlay.querySelectorAll('button, input')].filter((x) => x.offsetParent !== null);
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  $('auth-switch').addEventListener('click', () => { setMode(mode === 'signin' ? 'signup' : 'signin'); history.replaceState(null, '', mode === 'signup' ? '#signup' : '#login'); });
  $('auth-eye').addEventListener('click', () => {
    const p = $('auth-pass'); const show = p.type === 'password';
    p.type = show ? 'text' : 'password';
    $('auth-eye').innerHTML = show ? ICON.eyeOff : ICON.eye;
    $('auth-eye').setAttribute('aria-label', show ? T('auHidePass', 'Hide password') : T('auShowPass', 'Show password'));
  });

  // Buttons / links that open the popup: href="#login" or href="#signup"
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href="#login"], a[href="#signup"], a[href$="login.html"], a[href$="signup.html"]');
    if (!a || overlay.contains(a)) return;
    e.preventDefault();
    open(/signup/.test(a.getAttribute('href')) ? 'signup' : 'signin');
  });
  const fromHash = () => {
    if (location.hash === '#login') open('signin');
    else if (location.hash === '#signup') open('signup');
    else if (location.hash === '#logout') logOut();
  };
  window.addEventListener('hashchange', fromHash);

  fromHash();

  /* ---------------- messages ---------------- */
  function status(msg, kind) {
    const s = $('auth-status');
    s.className = 'auth-status' + (msg ? ' show' : '') + (kind ? ' ' + kind : '');
    s.innerHTML = msg || '';
  }
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fill = (key, fallback, vars = {}) => T(key, fallback).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  const MESSAGES = {
    name: () => T('auCheckUp', 'Please enter your name, a valid email and a password of at least 6 characters.'),
    email: () => (mode === 'signup' ? MESSAGES.name() : T('auCheckIn', 'Please enter a valid email and your password (at least 6 characters).')),
    password: () => MESSAGES.email(),
    exists: () => T('auErrExists', 'An account with this email already exists — sign in instead.'),
    'no-account': () => T('auErrNoAcc', 'No account with this email — sign up first.'),
    'wrong-password': () => T('auErrWrong', 'Wrong email or password.'),
    server: () => T('auErrServer', "Couldn't reach the Rumbo server. Check that it is running and try again."),
    crypto: () => T('auErrCrypto', "This browser can't create accounts here. Open Rumbo from its web address or in an up-to-date browser."),
  };

  // where to go after signing in: ?next=cart.html (only pages of this site), otherwise the home page
  function nextPage() {
    const n = new URLSearchParams(location.search).get('next') || '';
    return /^[a-z-]+\.html(\?[\w=&%.-]*)?$/.test(n) ? n : 'home.html';
  }
  function done(user) {
    status(`<b>${esc(fill('auWelcomeName', 'Welcome, {name}!', { name: user.name }))}</b>`, 'ok');
    setTimeout(() => { location.href = nextPage(); }, 700);
  }

  /* Log out (the header's button sends people here as index.html#logout) */
  function logOut() {
    if (window.Accounts) Accounts.signOut();
    history.replaceState(null, '', location.pathname);
  }

  /* ---------------- actions ---------------- */
  function validate() {
    let ok = true;
    const mark = (id, bad) => { $(id).closest('.inputForm').classList.toggle('invalid', bad); if (bad) ok = false; };
    if (mode === 'signup') mark('auth-name', !$('auth-name').value.trim());
    mark('auth-email', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($('auth-email').value.trim()));
    mark('auth-pass', $('auth-pass').value.length < 6);
    if (!ok) status(MESSAGES.email(), 'error');
    return ok;
  }

  $('auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validate()) return;
    const btn = $('auth-submit'); btn.disabled = true; status(T('auWait', 'Please wait…'));
    try {
      const email = $('auth-email').value.trim(), password = $('auth-pass').value;
      const r = mode === 'signin'
        ? await Accounts.signIn({ email, password, remember: $('auth-remember').checked })
        : await Accounts.signUp({ name: $('auth-name').value.trim(), email, password });
      if (r.ok) done(r.user);
      else {
        if (r.code === 'exists') { setMode('signin'); history.replaceState(null, '', location.search + '#login'); }   // switch first: it clears the message
        status((MESSAGES[r.code] || MESSAGES.email)(), 'error');
      }
    } catch (_) { status(MESSAGES.crypto(), 'error'); } finally { btn.disabled = false; }
  });

  window.RumboAuth = { open, close };
})();
