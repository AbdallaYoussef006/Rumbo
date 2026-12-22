/**
 * pages/experience.js — one experience in detail (experience.html?id=<id>)
 *   - Breadcrumb, photo, rating, facts, included features, map
 *   - Booking box with price and "Save to my trip"
 *   - Similar experiences in the same city
 * Owner: Functionality team (Members 2 & 3)
 */
App.start(() => {
  const { $, esc, img, params, ICON, fav, experienceCard, t } = App;
  const num = (n) => Number(n).toLocaleString(App.lang);
  const e = TravelDB.experience(params.get('id'), params.get('city'));

  App.renderHeader({ city: e ? e.cityId : undefined });
  App.renderFooter();

  if (!e) {
    $('#page').innerHTML = `
      <div class="notice">
        <h1>${t('xNotFound')}</h1>
        <p>${t('xNotFoundP')}</p>
        <a class="btn" href="home.html">${t('browse')}</a>
      </div>`;
    return;
  }

  const city = TravelDB.city(e.cityId);
  const place = e.locationId ? TravelDB.location(e.locationId, e.cityId) : null;
  const deal = e.price.discountPercent > 0;
  document.title = `${e.name} — Rumbo`;

  const facts = [
    [t('xCategory'), e.subcategory || e.category],
    e.duration === 'Flexible' ? [t('xDuration'), t('xFlexible')] : null,   // the data has no duration for the others → leave it out
    [t('xBooked'), t('xTravelers', { n: num(e.bookedCount) })],
    [t('xCancel'), e.freeCancellation ? t('freeCancel') : t('xNonRefund')],
  ].filter(Boolean);
  const similar = TravelDB.experiences({ city: e.cityId, category: e.category, sort: 'rating' })
    .filter((x) => x.id !== e.id).slice(0, 4);
  const hasMap = typeof e.lat === 'number' && typeof e.lng === 'number';
  // Google Maps finds the place by name (shows its card), centred on our coordinates
  const mapLabel = place && place.cityId === city.id ? `${place.name}, ${city.name}` : `${city.name}, ${city.country}`;
  const mapQuery = place && place.cityId === city.id ? mapLabel : `${e.lat},${e.lng}`;

  $('#page').innerHTML = `
    <nav class="crumbs" aria-label="Breadcrumb">
      <a href="home.html?city=${city.id}">${esc(city.name)}</a><span>›</span>
      ${place && place.cityId === city.id && place.experienceIds.length ? `<a href="home.html?city=${city.id}&place=${place.id}#all">${esc(place.name)}</a><span>›</span>` : ''}
      <span>${esc(e.subcategory || e.category || 'Experience')}</span>
    </nav>

    <div class="exp">
      <div>
        <div class="exp__img">${img(e.image, e.name, 'style="cursor:default"')}</div>
        <span class="card__cat" style="display:block;margin-top:18px">${esc(city.name)}, ${esc(city.country)}</span>
        <h1>${esc(e.name)}</h1>
        <div class="exp__meta">
          ${e.rating ? `<span class="rating">${ICON.star}<b>${e.rating}</b> ${t('xReviews', { n: num(e.reviewCount) })}</span>` : `<span class="rating"><b style="color:var(--brand)">${t('xNewExp')}</b></span>`}
          ${e.bookedCount > 50000 ? `<span class="badge" style="position:static">${t('bestseller')}</span>` : ''}
          ${e.isCombo ? `<span class="badge" style="position:static">${t('xCombo')}</span>` : ''}
        </div>

        <div class="facts">${facts.map(([k, v]) => `<div class="fact"><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>

        ${e.features.length ? `<h3 style="margin:8px 0 10px">${t('xIncluded')}</h3>
          <ul class="features">${e.features.map((f) => `<li>✓ ${esc(f)}</li>`).join('')}</ul>` : ''}

        ${hasMap ? `<h3 style="margin:22px 0 0">${t('xLocation')}</h3>
          <div class="map">
            <iframe title="${t('xLocation')}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen
              src="https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&ll=${e.lat},${e.lng}&z=15&hl=${encodeURIComponent(App.lang || 'en')}&output=embed"></iframe>
            <a class="map__bar" href="https://www.google.com/maps/dir/?api=1&destination=${e.lat},${e.lng}" target="_blank" rel="noopener">
              <span class="map__go">${t('xDirections')} →</span><span class="map__addr">${esc(mapLabel)}</span>
            </a>
          </div>` : ''}
      </div>

      <aside class="book">
        <div class="price">
          ${t('from')} ${deal ? `<s>${App.money(e.price.original)}</s>` : ''}<br><strong>${TravelDB.formatPrice(e.price)}</strong>
          <span style="color:var(--ink-3)"> ${t('xPerPerson')}</span>
          ${deal ? `<div class="off" style="margin:6px 0 0">${t('xSaveToday', { n: e.price.discountPercent })}</div>` : ''}
        </div>
        <button class="btn btn--ghost ${fav.has(e.id) ? 'on' : ''}" id="save-btn">${ICON.heart}<span>${fav.has(e.id) ? t('xSavedTrip') : t('xSaveTrip')}</span></button>
        <button class="btn" id="cart-btn">${ICON.cart}<span></span></button>
        <a class="btn btn--ghost" href="my-trip.html">${t('xViewTrip')}</a>
        <small>${t('xFine', { c: window.Locale ? Locale.currency : 'USD' })} ${e.freeCancellation ? t('xFreeAvail') : ''}</small>
      </aside>
    </div>

    ${similar.length ? `
    <section>
      <div class="sec-head"><div><h2>${t('xMoreIn', { cat: esc((e.category || t('experiences')).toLowerCase()), city: esc(city.name) })}</h2><p>${t('xTopSame')}</p></div></div>
      <div class="grid">${similar.map(experienceCard).join('')}</div>
    </section>` : ''}`;

  const cartBtn = $('#cart-btn');
  const paintCart = () => {
    const line = Cart.get(e.id);
    cartBtn.querySelector('span').textContent = e.price.from == null ? t('xUnavailable') : line ? t('xInCartGo', { n: line.qty }) : t('addCart');
    cartBtn.disabled = e.price.from == null;
  };
  cartBtn.addEventListener('click', () => { if (Cart.has(e.id)) location.href = 'cart.html'; else Cart.add(e.id, { cityId: e.cityId }); });
  Cart.on(paintCart); paintCart();

  const btn = $('#save-btn');
  const paint = (on) => { btn.classList.toggle('on', on); btn.querySelector('span').textContent = on ? t('xSavedTrip') : t('xSaveTrip'); };
  btn.addEventListener('click', () => paint(fav.toggle(e.id, e.cityId)));
  document.addEventListener('favorites-changed', (ev) => { if (ev.detail.id === e.id) paint(ev.detail.on); });
});
