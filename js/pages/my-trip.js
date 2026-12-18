/**
 * pages/my-trip.js — the saved favourites (my-trip.html)
 *   - Summary: count, total price per person, cities
 *   - Grid of saved experiences (updates when a heart is clicked)
 * Owner: Functionality team (Members 2 & 3)
 */
App.start(() => {
  const { $, fav, experienceCard, t, esc } = App;
  App.renderHeader();
  App.renderFooter();

  function render() {
    const items = fav.all().map((id) => TravelDB.experience(id, fav.cityOf(id))).filter(Boolean);
    if (!items.length) {
      $('#summary').innerHTML = '';
      $('#list').innerHTML = `
        <div class="notice">
          <h2>${t('tripEmpty')}</h2>
          <p>${t('tripEmptyP')}</p>
          <a class="btn" href="home.html">${t('findExp')}</a>
        </div>`;
      return;
    }
    const total = items.reduce((s, e) => s + (e.price.from || 0), 0);
    const cities = [...new Set(items.map((e) => TravelDB.city(e.cityId).name))];
    $('#summary').innerHTML = `
      <div class="trip-sum">
        <div><b>${items.length}</b>${items.length === 1 ? t('tripSaved1') : t('tripSavedN')}</div>
        <div><b>${App.money(total)}</b>${t('tripTotal')}</div>
        <div><b>${cities.length}</b>${cities.length === 1 ? t('tripCity1') : t('tripCityN')}: ${cities.map(esc).join(', ')}</div>
      </div>`;
    $('#list').innerHTML = `<div class="grid">${items.map(experienceCard).join('')}</div>`;
  }

  document.addEventListener('favorites-changed', render);
  render();
});
