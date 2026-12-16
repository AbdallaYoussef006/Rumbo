/**
 * pages/cart.js — the cart page (cart.html)
 *   - Lines grouped by city: guests, date, remove, save for later
 *   - Promo code, totals, undo, checkout form, past orders
 */
App.start(() => {
  const { $, esc, money, ICON } = App;
  App.renderHeader();
  App.renderFooter();

  let toast = null;      // message shown above the cart ("removed — Undo")
  let justOrdered = null;
  let problems = [];
  let promoMsg = null;

  const today = () => new Date().toISOString().slice(0, 10);

  function lineHTML(l) {
    const e = l.experience;
    if (!e) return `<div class="cart-line"><div></div><div><h3>Experience #${l.id} is no longer available</h3></div><button class="link" data-act="remove" data-id="${l.id}">Remove</button></div>`;
    const bad = problems.some((p) => p.id === l.id && /date/.test(p.code));
    return `
      <div class="cart-line">
        <a href="experience.html?id=${e.id}">${App.img(TravelDB.img(e.image, 300), e.name)}</a>
        <div>
          <h3><a href="experience.html?id=${e.id}">${esc(e.name)}</a></h3>
          <div class="meta">${esc(e.locationName || '')}${e.freeCancellation ? ' · Free cancellation' : ''}</div>
          <div class="ctl">
            ${l.perGroup ? '<span class="meta" style="margin:0">Per group</span>' : `
            <div class="qty"><button data-act="dec" data-id="${l.id}" aria-label="Fewer">−</button><span>${l.qty}</span><button data-act="inc" data-id="${l.id}" aria-label="More">+</button></div>`}
            <input type="date" min="${today()}" value="${l.date || ''}" data-act="date" data-id="${l.id}" class="${bad ? 'bad' : ''}" aria-label="Date">
            <button class="link" data-act="later" data-id="${l.id}">Save for later</button>
            <button class="link" data-act="remove" data-id="${l.id}">Remove</button>
          </div>
        </div>
        <div class="money">
          ${l.available ? `${l.savings > 0 ? `<s>${money(l.original * (l.perGroup ? 1 : l.qty))}</s>` : ''}<b>${money(l.total)}</b>
          <small>${l.perGroup ? 'flat price' : `${money(l.unit)} × ${l.qty}`}</small>` : '<b>Unavailable</b>'}
        </div>
      </div>`;
  }

  function sideHTML(t) {
    const promo = t.promo ? Cart.PROMOS[t.promo] : null;
    return `
      <aside class="cart-side">
        <h2>Summary</h2>
        <div class="row"><span>${t.quantity} ticket${t.quantity === 1 ? '' : 's'} · ${t.lines} experience${t.lines === 1 ? '' : 's'}</span><span>${money(t.subtotal)}</span></div>
        ${t.savings > 0 ? `<div class="row good"><span>Deals already included</span><span>−${money(t.savings)}</span></div>` : ''}
        ${t.discount > 0 ? `<div class="row good"><span>Promo ${esc(t.promo)} (${esc(promo.label)})</span><span>−${money(t.discount)}</span></div>` : ''}
        <div class="row total"><b>Total</b><b>${money(t.total)}</b></div>

        <div class="promo">
          <input id="promo-input" placeholder="Promo code" value="${t.promo ? esc(t.promo) : ''}" ${t.promo ? 'disabled' : ''}>
          ${t.promo ? '<button data-act="unpromo">Remove</button>' : '<button data-act="promo">Apply</button>'}
        </div>
        <div class="hint ${promoMsg ? (promoMsg.ok ? 'ok' : 'err') : ''}">${promoMsg ? esc(promoMsg.text) : 'Try RUMBO10, WELCOME5 or TRIP20 (over $200)'}</div>

        ${problems.length ? `<div class="problems">Fix this before checkout:<ul>${problems.map((p) => `<li>${esc(p.message)}</li>`).join('')}</ul></div>` : ''}
        <div class="field"><input id="c-name" placeholder="Full name" autocomplete="name"></div>
        <div class="field"><input id="c-email" type="email" placeholder="Email" autocomplete="email"></div>
        <button class="btn" data-act="checkout">Check out · ${money(t.total)}</button>
        <div class="cart-actions"><a class="link" href="home.html" style="font-size:12px;color:var(--ink-3)">Keep browsing</a><button class="link" data-act="clear">Empty cart</button></div>
        <p class="hint" style="margin-top:10px">Demo checkout: no payment is taken, the order is saved in this browser.</p>
      </aside>`;
  }

  function ordersHTML() {
    const list = Cart.orders();
    if (!list.length) return '';
    return `<h2>Your orders</h2>${list.map((o) => `
      <div class="order"><b>${esc(o.id)}</b> · ${money(o.totals.total)}<br>
      <small>${new Date(o.createdAt).toLocaleDateString()} · ${o.items.map((i) => esc(i.name) + (i.perGroup ? '' : ' ×' + i.qty)).join(', ')}</small></div>`).join('')}`;
  }

  function render() {
    $('#toast').innerHTML = toast ? `<span>${esc(toast)}</span><button data-act="undo">Undo</button>` : '';
    $('#orders').innerHTML = ordersHTML();
    const ok = justOrdered
      ? `<div class="order-ok"><b>${ICON.check} Order ${esc(justOrdered.id)} confirmed</b><br>Thanks ${esc(justOrdered.customer.name)} — we saved your ${justOrdered.items.length} experience${justOrdered.items.length === 1 ? '' : 's'} (${money(justOrdered.totals.total)}).</div>` : '';

    if (Cart.isEmpty()) {
      $('#cart').innerHTML = `${ok}<div class="notice"><h2>Your cart is empty</h2><p>Open an experience and tap <b>Add to cart</b>, or move something over from your saved trip.</p><a class="btn" href="home.html">Find experiences</a></div>
        ${favoritesHTML()}`;
      return;
    }
    const t = Cart.totals();
    $('#cart').innerHTML = `${ok}<div class="cart-layout"><div>
      ${Cart.byCity().map((g) => `<h3 class="cart-city">${esc(g.city)} · ${money(g.subtotal)}</h3>${g.items.map(lineHTML).join('')}`).join('')}
      ${favoritesHTML()}</div>${sideHTML(t)}</div>`;
  }

  function favoritesHTML() {
    const favs = App.fav.all().map((id) => TravelDB.experience(id)).filter((e) => e && !Cart.has(e.id));
    if (!favs.length) return '';
    return `<h3 class="cart-city" style="margin-top:26px">Saved for later</h3>${favs.map((e) => `
      <div class="cart-line"><a href="experience.html?id=${e.id}">${App.img(TravelDB.img(e.image, 300), e.name)}</a>
        <div><h3>${esc(e.name)}</h3><div class="meta">${esc(e.locationName || '')}</div>
        <div class="ctl"><button class="btn btn--ghost" style="height:34px;font-size:13px" data-act="fromfav" data-id="${e.id}">Move to cart</button></div></div>
        <div class="money"><b>${e.price.from == null ? 'Unavailable' : money(e.price.from)}</b></div></div>`).join('')}`;
  }

  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el || el.tagName === 'INPUT') return;
    const id = Number(el.dataset.id);
    const act = el.dataset.act;
    problems = []; justOrdered = null;
    if (act !== 'promo' && act !== 'unpromo') promoMsg = null;
    if (act === 'inc') { Cart.increment(id); toast = null; }
    else if (act === 'dec') { Cart.decrement(id); toast = null; }
    else if (act === 'remove') { Cart.remove(id); toast = 'Removed from your cart.'; }
    else if (act === 'later') { Cart.saveForLater(id); toast = 'Saved for later in My trip.'; }
    else if (act === 'fromfav') { Cart.moveFromFavorites(id); toast = null; }
    else if (act === 'clear') { if (Cart.clear()) toast = 'Cart emptied.'; }
    else if (act === 'undo') { Cart.undo(); toast = null; }
    else if (act === 'promo') { const r = Cart.applyPromo($('#promo-input').value); promoMsg = r.ok ? { ok: true, text: `Code applied: ${r.label}` } : { ok: false, text: r.error }; }
    else if (act === 'unpromo') { Cart.removePromo(); promoMsg = null; }
    else if (act === 'checkout') {
      const r = Cart.checkout({ name: $('#c-name').value, email: $('#c-email').value });
      if (r.ok) { justOrdered = r.order; toast = null; } else problems = r.problems;
      if (!r.ok) { const keepName = $('#c-name').value, keepEmail = $('#c-email').value; render(); $('#c-name').value = keepName; $('#c-email').value = keepEmail; return; }
    }
    render();
  });

  document.addEventListener('change', (ev) => {
    const el = ev.target.closest('input[data-act="date"]');
    if (!el) return;
    if (!Cart.setDate(Number(el.dataset.id), el.value || null)) { el.classList.add('bad'); return; }
    problems = []; render();
  });

  document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.id === 'promo-input') document.querySelector('[data-act="promo"]').click(); });

  Cart.on(() => { /* keep the header count right; the page re-renders itself after each action */ });
  render();
});
