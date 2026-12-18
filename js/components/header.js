/**
 * components/header.js — builds the top bar on every page.
 *
 *   App.renderHeader({ city, onCityChange, overPhoto })
 *     city          city selected in the picker (default: ?city= or Cairo)
 *     onCityChange  function(cityId) — if missing, changing city opens home.html?city=…
 *     overPhoto     CSS selector of a hero photo (home page): the bar is clear glass
 *                   with white text until the photo is scrolled past
 *
 * Contains: logo (→ home page) · city picker (city-picker.js) · live search · language & currency ·
 * light/dark switch · Destinations · Trip planner · favourites counter · Sign in / user.
 * Uses: city-picker.js, search.js, locale-picker.js, theme-switch.js, favorites.js
 * Styles: css/components/header.css · Owner: UI — Boudy · logic — Functionality team (Members 2 & 3)
 */
(function (App) {
  const { $, esc, ICON, t, params } = App;

  /* Signed-in user (saved by js/features/auth.js after a successful sign-in) */
  function currentUser() { try { return JSON.parse(localStorage.getItem('rumbo:user')); } catch { return null; } }
  function userChip() {
    const u = currentUser();
    if (!u) return `<a class="sign-in-link hide-md nav-ic" href="index.html#login" title="${t('signIn')}">${ICON.user}<span>${t('signIn')}</span></a>`;
    const initial = esc((u.name || u.email || '?').trim().charAt(0).toUpperCase());
    const pic = u.photo ? `<img src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : '';
    return `<span class="user-chip" title="${esc(u.email)}"><span class="user-chip__avatar">${initial}${pic}</span>` +
           `<span class="user-chip__name hide-md">${esc((u.name || '').split(' ')[0])}</span>` +
           `<button type="button" class="user-chip__out" id="logout-btn">${t('logOut')}</button></span>`;
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#logout-btn')) return;
    try { localStorage.removeItem('rumbo:user'); } catch { /* ignore */ }
    location.href = 'index.html#logout';   // js/features/auth.js signs out of Firebase there
  });

  function renderHeader(opts = {}) {
    // only a real city id goes into the links: anything else in ?city= (e.g. HTML) falls back to Cairo
    const asked = String(opts.city || params.get('city') || '').toLowerCase();
    const city = (window.TravelDB && TravelDB.city(asked) || {}).id || 'cairo';
    const header = document.createElement('header');
    header.className = 'header';
    header.innerHTML = `
      <div class="wrap header__row">
        <a class="logo" href="home.html?city=${city}" aria-label="Rumbo — Travel &amp; Tours, home" title="Home"><img class="logo__img" src="assets/logo/rumbo-logo-blue-framed.png" alt="Rumbo — Travel &amp; Tours" width="131" height="44"></a>
        ${App.cityPicker.markup(city)}
        <div class="search">
          ${ICON.search}
          <input id="search-input" type="search" placeholder="${esc(t('search'))}" autocomplete="off">
          <div class="search__results" id="search-results"></div>
        </div>
        <nav class="nav">
          ${App.localeButton()}
          ${App.themeSwitch()}
          <span class="nav-break" aria-hidden="true"></span>
          <a class="hide-md nav-ic" href="home.html?city=${city}#destinations" title="${t('destinations')}">${ICON.plane}<span>${t('destinations')}</span></a>
          <a class="hide-md nav-ic" href="planner.html${asked && city === asked ? `?city=${city}` : ''}" title="${t('planner')}">${ICON.calendar}<span>${t('planner')}</span></a>
          <a class="fav-link" href="my-trip.html" title="${t('myTrip')}">${ICON.heart}<span class="fav-count" id="fav-count">0</span></a>
          <a class="fav-link cart-link" href="cart.html" title="${t('cartTitle')}">${ICON.cart}<span class="fav-count" id="cart-count">0</span></a>
          ${userChip()}
        </nav>
      </div>`;
    document.body.prepend(header);

    $('#city-select').addEventListener('change', (e) => {
      App.search.close();
      if (opts.onCityChange) opts.onCityChange(e.target.value);
      else location.href = `home.html?city=${e.target.value}`;
    });
    $('#search-input').addEventListener('input', (e) => App.search.render(e.target.value));
    App.cityPicker.init();
    App.theme.init();
    App.localePicker.init();

    // labels -> icons only when the bar can't fit everything (small screen, zoom, long language)
    const row = header.querySelector('.header__row');
    const fitNav = () => {
      header.classList.remove('nav-compact');
      if (row.scrollWidth > row.clientWidth + 1) header.classList.add('nav-compact');
    };
    fitNav();
    addEventListener('resize', fitNav);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitNav);

    // home page: clear glass with white text over the photo, until it is scrolled past
    if (opts.overPhoto) {
      document.body.classList.add('has-photo-header');
      const wide = matchMedia('(min-width: 761px)');
      const update = () => {
        const photo = document.querySelector(opts.overPhoto);
        const limit = photo ? photo.getBoundingClientRect().bottom - header.offsetHeight - 40 : 0;
        header.classList.toggle('on-photo', wide.matches && limit > 0);
      };
      addEventListener('scroll', update, { passive: true });
      addEventListener('resize', update);
      update();
    }
    App.updateFavCount();
    if (window.Cart) Cart.updateCount();
  }

  App.renderHeader = renderHeader;
})(window.App);
