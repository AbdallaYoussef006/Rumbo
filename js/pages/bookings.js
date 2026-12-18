/**
 * pages/bookings.js — "My bookings" (bookings.html)
 * The signed-in account's booking history from js/features/accounts.js: Upcoming / Past / All,
 * a ticket card per booking, totals, and the account as a .json file (download / load).
 * Signed out: a prompt to sign in or sign up (they come back here afterwards).
 */
App.start(() => {
  const { $, esc, money, t } = App;
  App.renderHeader();
  App.renderFooter();
  document.title = `${t('bookings')} — Rumbo`;

  const lang = App.lang;
  const fill = (key, vars) => t(key, vars);
  const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const day = (iso) => { try { return new Date(iso + 'T12:00:00').toLocaleDateString(lang, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); } catch { return iso; } };
  const booked = (iso) => { try { return new Date(iso).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return ''; } };
  const WALLETS = { visa: 'Visa', mastercard: 'Mastercard', paypal: 'PayPal', googlepay: 'Google Pay', applepay: 'Apple Pay' };
  const paidWith = (p) => (p ? (p.method === 'card' ? fill('bkCard', { b: p.brand || 'Card', n: p.last4 }) : WALLETS[p.method] || p.method) : '');

  // a booking is "upcoming" until its last experience date has passed (no date yet → upcoming)
  const lastDate = (o) => o.items.map((i) => i.date).filter(Boolean).sort().pop() || null;
  const upcoming = (o) => { const d = lastDate(o); return !d || d >= today(); };

  let tab = 'upcoming';

  function signedOutHTML() {
    return `
      <div class="ck-head"><div><h1>${t('bookings')}</h1></div></div>
      <div class="bk-gate glass">
        <span class="bk-gate__icon">${App.ICON.user}</span>
        <h2>${t('bkSignIn')}</h2>
        <p>${t('bkSignInP')}</p>
        <div class="bk-gate__btns">
          <a class="btn" href="index.html?next=bookings.html#login">${t('signIn')}</a>
          <a class="btn btn--ghost" href="index.html?next=bookings.html#signup">${t('spSignup')}</a>
        </div>
      </div>`;
  }

  function bookingHTML(o) {
    const up = upcoming(o);
    const items = o.items.map((i) => {
      const e = TravelDB.experience(i.id, i.cityId);
      const city = TravelDB.city(i.cityId);
      const link = `experience.html?id=${Number(i.id)}&city=${esc(i.cityId)}`;
      const who = i.perGroup ? t('bkGroup') : (i.qty === 1 ? t('bkGuest1') : fill('bkGuestN', { n: i.qty }));
      return `
        <li class="bk-item">
          <a class="bk-item__img" href="${link}">${e ? App.img(TravelDB.img(e.image, 200), e.name) : ''}</a>
          <div class="bk-item__txt">
            <a class="bk-item__name" href="${link}">${esc(i.name)}</a>
            <small>${city ? esc(city.name) + ' · ' : ''}${i.date ? day(i.date) : t('bkNoDate')} · ${who}</small>
          </div>
          <b>${money(i.total)}</b>
        </li>`;
    }).join('');
    return `
      <article class="bk glass ${up ? '' : 'bk--past'}">
        <header class="bk__head">
          <div><span class="mono">${esc(o.id)}</span><small>${fill('bkBooked', { date: booked(o.createdAt) })}</small></div>
          <span class="bk-status ${up ? 'up' : 'done'}">${up ? t('bkUpcoming') : t('bkDone')}</span>
        </header>
        <ul class="bk__items">${items}</ul>
        <div class="bk__foot">
          <span>${o.payment ? fill('bkPaid', { m: esc(paidWith(o.payment)) }) : ''}${o.totals.discount > 0 ? ` · ${fill('bkPromo', { code: esc(o.totals.promo) })} −${money(o.totals.discount)}` : ''}</span>
          <span class="bk__total">${t('bkTotal')} <b>${money(o.totals.total)}</b></span>
        </div>
      </article>`;
  }

  function render() {
    const root = $('#bookings');
    const me = Accounts.current();
    if (!me) { root.innerHTML = signedOutHTML(); return; }

    const all = Accounts.bookings();
    const list = all.filter((o) => (tab === 'all' ? true : tab === 'upcoming' ? upcoming(o) : !upcoming(o)));
    const spent = all.reduce((s, o) => s + (Number(o.totals.total) || 0), 0);
    const exps = all.reduce((s, o) => s + o.items.length, 0);
    const next = all.flatMap((o) => o.items.map((i) => i.date)).filter((d) => d && d >= today()).sort()[0];
    const count = (k) => all.filter((o) => (k === 'all' ? true : k === 'upcoming' ? upcoming(o) : !upcoming(o))).length;

    root.innerHTML = `
      <div class="ck-head"><div><h1>${t('bookings')}</h1><p>${fill('bkSub', { name: esc(me.name), email: esc(me.email) })}</p></div></div>
      ${all.length ? `
        <div class="bk-stats">
          <div class="glass"><b>${all.length}</b><span>${all.length === 1 ? t('bkCount1') : t('bkCount')}</span></div>
          <div class="glass"><b>${exps}</b><span>${t('bkExps')}</span></div>
          <div class="glass"><b>${money(spent)}</b><span>${t('bkSpent')}</span></div>
          <div class="glass"><b>${next ? day(next) : '—'}</b><span>${t('bkNext')}</span></div>
        </div>
        <div class="bk-tabs" role="tablist">${['upcoming', 'past', 'all'].map((k) => `
          <button role="tab" aria-selected="${tab === k}" class="${tab === k ? 'on' : ''}" data-tab="${k}">${t(k === 'upcoming' ? 'bkUpcoming' : k === 'past' ? 'bkPast' : 'bkAll')} <span>${count(k)}</span></button>`).join('')}</div>
        <div class="bk-list">${list.length ? list.map(bookingHTML).join('') : `<p class="bk-none glass">${t('bkEmptyTab')}</p>`}</div>` : `
        <div class="bk-gate glass">
          <span class="bk-gate__icon">${App.ICON.calendar}</span>
          <h2>${t('bkEmpty')}</h2>
          <p>${t('bkEmptyP')}</p>
          <div class="bk-gate__btns"><a class="btn" href="home.html">${t('findExp')}</a><a class="btn btn--ghost" href="cart.html">${t('cartTitle')}</a></div>
        </div>`}`;
  }

  document.addEventListener('click', (e) => {
    const tb = e.target.closest('[data-tab]');
    if (tb) { tab = tb.dataset.tab; render(); }
  });

  window.addEventListener('storage', (e) => { if (/^rumbo:(accounts|user|my-bookings)$/.test(e.key || '')) render(); });
  window.addEventListener('accounts-changed', render);
  render();
  Accounts.sync();   // with the server: get the latest bookings from data/accounts.json
});
