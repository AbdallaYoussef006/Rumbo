/**
 * components/transitions.js — smooth page changes.
 *   - every page change cross-fades instead of flashing
 *   - click an experience card → its photo grows into the big photo on the experience page
 *   - going back → the big photo shrinks back into its card
 *
 * Uses the browser's View Transitions (Chrome, Edge, Safari 18.2+). Other browsers simply change page as before.
 * The pairing works by giving the clicked card and the big photo the same "view-transition-name" (exp-photo).
 * Needs the site to be opened from a server (Live Server / GitHub Pages), not a file:// address.
 * Switch: App.fx.transitions (js/core/fx.js) · timing: css/components/effects.css
 */
(function (App) {
  // a transition cut short (a quick second click, skipTransition) rejects its promises — that's normal, so don't report it as an error
  const quiet = (vt) => { if (vt) [vt.ready, vt.finished, vt.updateCallbackDone].forEach((pr) => pr && pr.catch(() => {})); };
  window.addEventListener('pageswap', (e) => quiet(e.viewTransition));
  window.addEventListener('pagereveal', (e) => quiet(e.viewTransition));

  // switched off → cancel the browser's transition so pages change instantly, like before
  if (!App.fx || !App.fx.transitions) {
    window.addEventListener('pageswap', (e) => { if (e.viewTransition) e.viewTransition.skipTransition(); });
    return;
  }

  const NAME = 'exp-photo';
  const photoOf = (card) => card.querySelector('.card__img') || card;      // .card → its photo box; .pic is the photo itself
  const clear = () => document.querySelectorAll('[data-vt]').forEach((el) => { el.style.viewTransitionName = ''; el.removeAttribute('data-vt'); });
  const mark = (el, name) => { el.style.viewTransitionName = name; el.setAttribute('data-vt', ''); };

  // leaving: tag the clicked card's photo (capture phase, so it runs before cards.js changes the page)
  document.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-fav]')) return;
    const card = ev.target.closest('[data-exp]');
    if (!card) return;
    clear();
    const big = document.querySelector('.exp__img');       // on an experience page the big photo already has the name
    if (big) mark(big, 'none');
    mark(photoOf(card), NAME);
  }, true);

  // arriving: coming back from an experience → tag that experience's card so the photo shrinks into it
  window.addEventListener('pagereveal', (e) => {
    if (!e.viewTransition) { clear(); return; }
    try {
      const from = window.navigation && navigation.activation && navigation.activation.from;
      const id = from ? new URL(from.url).searchParams.get('id') : null;
      const cameFromExperience = from && /experience\.html/.test(from.url);
      if (cameFromExperience && id && !document.querySelector('.exp__img') && !document.querySelector('[data-vt]')) {
        const cards = [...document.querySelectorAll(`[data-exp="${CSS.escape(id)}"]`)];
        const onScreen = cards.find((c) => { const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; });
        if (onScreen) mark(photoOf(onScreen), NAME);
      }
    } catch { /* older browser: plain cross-fade */ }
    e.viewTransition.finished.catch(() => {}).finally(clear);
  });
})(window.App);
