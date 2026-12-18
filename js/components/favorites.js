/**
 * components/favorites.js — saving experiences to "My trip" (the heart buttons).
 *
 *   App.fav.all()              ids of saved experiences
 *   App.fav.has(id)            is it saved?
 *   App.fav.toggle(id, city)   save / remove, returns the new state (city: where it was saved —
 *                              the same ticket id can exist in two cities)
 *   App.fav.cityOf(id)         the city it was saved from, if known
 *   App.updateFavCount() refresh the number on the header heart
 *
 * Saved in this browser (localStorage "rumbo:favorites", cities in "rumbo:fav-cities").
 * Broken saved data is ignored instead of breaking the page. Fires a "favorites-changed" event.
 * Any button with data-fav="<experience id>" works as a heart automatically.
 * Owner: Functionality team (Members 2 & 3)
 */
(function (App) {
  const fav = {
    key: 'rumbo:favorites',
    all() {
      try {
        const saved = JSON.parse(localStorage.getItem(this.key) ?? localStorage.getItem('rehla:favorites')); // keeps favorites saved before the rename
        // only whole numbers, once each — anything else in storage is skipped
        return Array.isArray(saved) ? [...new Set(saved.map(Number).filter((n) => Number.isInteger(n) && n > 0))] : [];
      } catch { return []; }
    },
    cities() {
      try { const m = JSON.parse(localStorage.getItem('rumbo:fav-cities')); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; } catch { return {}; }
    },
    cityOf(id) { const c = this.cities()[Number(id)]; return typeof c === 'string' ? c : null; },
    has(id) { return this.all().includes(Number(id)); },
    toggle(id, city) {
      id = Number(id);
      const list = this.all();
      const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
      const cities = this.cities();
      if (next.includes(id) && city) cities[id] = String(city); else delete cities[id];
      try { localStorage.setItem(this.key, JSON.stringify(next)); localStorage.setItem('rumbo:fav-cities', JSON.stringify(cities)); } catch { /* private mode: ignore */ }
      updateFavCount();
      document.dispatchEvent(new CustomEvent('favorites-changed', { detail: { id, on: next.includes(id) } }));
      return next.includes(id);
    },
  };

  function updateFavCount() { const el = App.$('#fav-count'); if (el) el.textContent = fav.all().length; }

  // every heart on the page: [data-fav]
  document.addEventListener('click', (ev) => {
    const heart = ev.target.closest('[data-fav]');
    if (!heart) return;
    ev.preventDefault(); ev.stopPropagation();
    const host = heart.closest('[data-city]');
    const on = fav.toggle(heart.dataset.fav, heart.dataset.city || (host && host.dataset.city));
    document.querySelectorAll(`[data-fav="${heart.dataset.fav}"]`).forEach((b) => b.classList.toggle('on', on));
  });

  Object.assign(App, { fav, updateFavCount });
})(window.App);
