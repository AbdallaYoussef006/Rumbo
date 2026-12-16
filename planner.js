/**
 * pages/planner.js — Smart Trip Planner (planner.html)
 *
 *   Pick a city, a number of days and a budget → a day-by-day plan built from the best-rated experiences.
 *
 *   Part 1  The planning logic  (window.TripPlanner.buildPlan — no DOM, easy to test)
 *   Part 2  The page            (form, summary, day sections; reuses App.experienceCard)
 *
 * How the plan is built (buildPlan):
 *   1. Candidates  Real activities only (no transfers, SIM cards, passes or combo bundles), rated, one per place.
 *   2. Score       Rating weighed by number of reviews, so 4.8★ from 30 people doesn't beat 4.7★ from 20,000.
 *   3. Pick        Best score first, while keeping enough budget for the remaining time slots.
 *                  Then fill any free slots and swap in better-rated options with the money left over.
 *   4. Arrange     Each day = 2 daytime slots + 1 evening slot. Day trips / theme parks take a whole day,
 *                  shows and dinner cruises go to the evening, and each day is grouped by location.
 *
 * Prices are USD per person (the database currency); the page converts for display.
 * Owner: Boudy (team lead, planner logic) + Functionality team
 */
(function () {
  'use strict';

  /* =====================================================================
     PART 1 — PLANNING LOGIC
     ===================================================================== */
  const MAX_DAYS = 7;
  const SLOTS = { day: 2, evening: 1 };   // per day: morning + afternoon, and one evening
  const NEAR_KM = 2.5;                    // "same area" when grouping a day
  const MAX_KM = { day: 60, evening: 60, full: 200 };   // farther than this from the city centre = not a trip from here

  const SKIP_CATEGORY = /^(transportation|travel services)$/i;   // transfers, passes, SIM cards, lounges
  const SKIP_SUBCATEGORY = /city cards|adult shows|combos/i;     // bundles overlap with single tickets
  const FULL_DAY = /day trips|theme parks|water parks/i;
  const AFTERNOON = /cruise|observation|wellness|winer|helicopter/i;
  const EVENING_NAME = /\b(evening|night|illuminated|sunset|dinner|after dark)\b/i;

  /** 'full' = takes the whole day · 'evening' = shows & dinners · 'day' = morning or afternoon */
  function kindOf(e) {
    if (FULL_DAY.test(e.subcategory || '')) return 'full';
    if (e.category === 'Entertainment' || /dinner cruises|dining/i.test(e.subcategory || '') || EVENING_NAME.test(e.name || '')) return 'evening';
    return 'day';
  }

  /** Rating pulled towards the city's average when there are few reviews. */
  function scoreOf(e, mean) {
    const m = 300, v = e.reviewCount || 0;
    return (v / (v + m)) * e.rating + (m / (v + m)) * mean;
  }

  /** Every experience of the city that can go in a plan, best score first, one per place. */
  function candidates(cityId) {
    const city = TravelDB.city(cityId);
    const all = TravelDB.experiences({ city: cityId });
    const rated = all.filter((e) => e.rating);
    const mean = rated.length ? rated.reduce((s, e) => s + e.rating, 0) / rated.length : 4.5;
    const list = rated
      .filter((e) => e.price.from != null && !e.isCombo
        && !SKIP_CATEGORY.test(e.category || '') && !SKIP_SUBCATEGORY.test(e.subcategory || ''))
      .map((e) => ({
        e, price: e.price.from, score: scoreOf(e, mean), kind: kindOf(e),
        late: AFTERNOON.test(`${e.category || ''} ${e.subcategory || ''}`),
      }))
      .filter((c) => !city || c.e.lat == null || km(city, c.e) <= MAX_KM[c.kind])
      .sort((a, b) => b.score - a.score);
    const seen = new Set();
    return list.filter((c) => {                       // keep only the best experience of each place
      const k = c.e.locationId;
      if (k == null) return true;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  const km = (a, b) => {
    const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(h));
  };

  /**
   * @param {string} cityId
   * @param {number} days    1…7
   * @param {number} budget  per person, USD
   * @returns {{days:Array, count:number, total:number, left:number, budget:number, avgRating:number,
   *            openDays:number, reason:('budget'|'supply'|null), cheapest:number|null, poolSize:number}}
   */
  function buildPlan(cityId, days, budget) {
    days = Math.min(MAX_DAYS, Math.max(1, Math.round(days) || 1));
    const pool = candidates(cityId);
    const prices = pool.map((c) => c.price).sort((a, b) => a - b);
    const floor = prices.length ? prices[Math.floor(prices.length * 0.25)] : 0;   // a "typical cheap" slot

    const cap = { day: SLOTS.day * days, evening: SLOTS.evening * days };
    const used = { day: 0, evening: 0 };
    const picked = new Set();
    let left = budget;

    const need = (c) => (c.kind === 'evening' ? { day: 0, evening: 1 } : { day: c.kind === 'full' ? 2 : 1, evening: 0 });
    const fits = (c) => { const n = need(c); return used.day + n.day <= cap.day && used.evening + n.evening <= cap.evening; };
    const take = (c) => { const n = need(c); used.day += n.day; used.evening += n.evening; left -= c.price; picked.add(c); };
    const drop = (c) => { const n = need(c); used.day -= n.day; used.evening -= n.evening; left += c.price; picked.delete(c); };

    // 1) best score first — but keep enough money for the slots still to fill
    for (const c of pool) {
      if (!fits(c)) continue;
      const n = need(c);
      const slotsAfter = (cap.day - used.day - n.day) + (cap.evening - used.evening - n.evening);
      const reserve = Math.min(slotsAfter, pool.length - picked.size - 1) * floor;
      if (c.price + reserve <= left) take(c);
    }
    // 2) fill whatever is still free and affordable
    for (const c of pool) if (!picked.has(c) && fits(c) && c.price <= left) take(c);
    // 3) spend the leftover: swap a pick for a better-rated one of the same kind
    for (let guard = 0, swapped = true; swapped && guard < 60; guard++) {
      swapped = false;
      for (const p of [...picked].sort((a, b) => a.score - b.score)) {
        const better = pool.find((c) => !picked.has(c) && c.kind === p.kind && c.score > p.score && c.price <= left + p.price);
        if (better) { drop(p); take(better); swapped = true; break; }
      }
    }

    const dayList = arrange([...picked], days);
    const total = [...picked].reduce((s, c) => s + c.price, 0);
    const daySlotsOpen = cap.day - used.day;   // (a city with no evening shows isn't "missing" anything)
    return {
      days: dayList,
      count: picked.size,
      total,
      left: budget - total,
      budget,
      avgRating: picked.size ? [...picked].reduce((s, c) => s + c.e.rating, 0) / picked.size : 0,
      openDays: dayList.filter((d) => !d.items.length).length,
      // why isn't every slot filled? money (something fits but costs too much) or not enough good experiences
      reason: daySlotsOpen <= 0 ? null : pool.some((c) => !picked.has(c) && c.kind !== 'evening' && fits(c)) ? 'budget' : 'supply',
      cheapest: prices.length ? prices[0] : null,
      poolSize: pool.length,
    };
  }

  /** Spread the picks over the days: whole-day items alone, the rest grouped by location, evenings last. */
  function arrange(picks, days) {
    const D = Array.from({ length: days }, () => ({ full: null, day: [], evening: null }));
    const byScore = (a, b) => b.score - a.score;
    const spot = (c) => ({ lat: c.e.lat, lng: c.e.lng });
    const centre = (d) => {
      const pts = [d.full, ...d.day, d.evening].filter(Boolean);
      if (!pts.length) return null;
      return { lat: pts.reduce((s, c) => s + c.e.lat, 0) / pts.length, lng: pts.reduce((s, c) => s + c.e.lng, 0) / pts.length };
    };
    const cost = (c, d) => { const ct = centre(d); return ct ? km(spot(c), ct) : NEAR_KM; };   // an empty day counts as "2.5 km away"

    picks.filter((c) => c.kind === 'full').sort(byScore).forEach((c, i) => { D[i].full = c; });

    // daytime items: the first one of each open day is a "seed" — the best one, then the ones farthest from the seeds so far
    // (so days are spread over the city and none is left empty); the rest join the day whose seeds are closest
    const open = D.filter((d) => !d.full);
    const rest = picks.filter((c) => c.kind === 'day').sort(byScore);
    const seeds = [];
    while (seeds.length < Math.min(open.length, rest.length + seeds.length) && rest.length) {
      let at = 0;
      if (seeds.length) {
        let far = -1;
        rest.forEach((c, i) => {
          const d = Math.min(...seeds.map((s) => km(spot(c), spot(s))));
          if (d > far) { far = d; at = i; }
        });
      }
      seeds.push(rest.splice(at, 1)[0]);
    }
    seeds.forEach((c, i) => open[i].day.push(c));
    for (const c of rest) {
      const options = open.filter((d) => d.day.length < SLOTS.day);
      options.reduce((a, d) => (a === null || cost(c, d) < cost(c, a) ? d : a), null).day.push(c);
    }
    for (const c of picks.filter((c) => c.kind === 'evening').sort(byScore)) {
      const options = D.filter((d) => !d.evening);
      options.reduce((a, d) => (a === null || cost(c, d) < cost(c, a) ? d : a), null).evening = c;
    }

    return D.map((d) => {
      const dayItems = [...d.day].sort((a, b) => (a.late - b.late) || (b.score - a.score));   // sights first, cruises / views later
      const items = [];
      if (d.full) items.push({ c: d.full, slot: 'Full day' });
      dayItems.forEach((c, i) => items.push({ c, slot: dayItems.length === 1 ? (c.late ? 'Afternoon' : 'Morning') : (i === 0 ? 'Morning' : 'Afternoon') }));
      if (d.evening) items.push({ c: d.evening, slot: 'Evening' });
      return { items, total: items.reduce((s, it) => s + it.c.price, 0), score: items.reduce((s, it) => s + it.c.score, 0) };
    }).sort((a, b) => (b.items.length ? 1 : 0) - (a.items.length ? 1 : 0) || b.score - a.score);   // best days first, free days last
  }

  window.TripPlanner = { buildPlan, candidates, MAX_DAYS };

  if (typeof App === 'undefined') return;   // (running outside the browser, e.g. in a test)

  /* =====================================================================
     PART 2 — THE PAGE
     ===================================================================== */
  App.start(() => {
    const { $, esc, fav, money } = App;
    const L = window.Locale;
    const rate = L.RATES[L.currency] || 1;
    const PRESETS = [{ name: 'Tight', perDay: 40 }, { name: 'Comfortable', perDay: 90 }, { name: 'Splurge', perDay: 180 }];   // USD per day

    const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
    const saved = read('rumbo:planner');
    const trip = read('rumbo:trip-search');           // date picked on the home page (optional)
    const cities = TravelDB.cities().slice().sort((a, b) => a.name.localeCompare(b.name));
    const q = App.params;

    const clampDays = (n) => Math.min(MAX_DAYS, Math.max(1, Math.round(Number(n)) || 3));
    const cityId = [q.get('city'), saved.city, 'cairo'].find((id) => id && TravelDB.city(id));
    const state = { city: cityId, days: clampDays(q.get('days') || saved.days), perDay: 90, budget: 0 };
    if (Number(q.get('budget')) > 0) { state.budget = Number(q.get('budget')); state.perDay = null; }
    else if (saved.perDay === null && Number(saved.budget) > 0) { state.budget = Number(saved.budget); state.perDay = null; }
    else if (PRESETS.some((p) => p.perDay === saved.perDay)) state.perDay = saved.perDay;
    if (state.perDay) state.budget = state.perDay * state.days;

    /* ---- helpers ---- */
    const localNice = (usd) => {                       // a budget in the chosen currency, rounded to 2 significant digits
      const v = usd * rate;
      if (v < 100) return Math.max(1, Math.round(v));
      const p = 10 ** (Math.floor(Math.log10(v)) - 1);
      return Math.round(v / p) * p;
    };
    const dayWord = (n) => `${n} day${n === 1 ? '' : 's'}`;
    const dateOf = (i) => {
      if (!trip.date) return '';
      const d = new Date(trip.date + 'T12:00');
      if (isNaN(d)) return '';
      d.setDate(d.getDate() + i);
      return d.toLocaleDateString(App.lang, { weekday: 'long', day: 'numeric', month: 'short' });
    };

    /* ---- header + form ---- */
    App.renderHeader({ city: state.city, onCityChange: (id) => setCity(id) });
    App.renderFooter();

    $('#pl-city').innerHTML = cities.map((c) => `<option value="${c.id}">${esc(c.name)}, ${esc(c.country)}</option>`).join('');
    $('#pl-cur').textContent = L.symbol(L.currency) || L.currency;
    $('#pl-cur-code').textContent = L.currency;

    function paintForm() {
      $('#pl-city').value = state.city;
      const c = TravelDB.city(state.city);
      $('#pl-city-label').textContent = c ? `${c.name}, ${c.country}` : '';
      $('#pl-days-text').textContent = dayWord(state.days);
      $('#pl-minus').disabled = state.days <= 1;
      $('#pl-plus').disabled = state.days >= MAX_DAYS;
      if (document.activeElement !== $('#pl-budget')) $('#pl-budget').value = localNice(state.budget);
      $('#pl-presets').innerHTML = PRESETS.map((p) =>
        `<button type="button" class="chip ${state.perDay === p.perDay ? 'on' : ''}" data-perday="${p.perDay}">${p.name} · ${money(p.perDay, true)}/day</button>`).join('');
    }

    function setCity(id) { state.city = id; App.cityPicker.set(id); run(); }
    function setDays(n) { state.days = clampDays(n); if (state.perDay) state.budget = state.perDay * state.days; run(); }

    $('#pl-city').addEventListener('change', (e) => setCity(e.target.value));
    // the city box opens the site's frosted-glass list (same as the home search) instead of the browser's dropdown
    $('#pl-city-field').addEventListener('click', (e) => {
      if (e.target.closest('.gp-panel')) return;
      if ($('#pl-city-field').classList.contains('is-open')) { App.popover.close(); return; }   // second click closes it
      App.popover.list($('#pl-city-field'), {
        label: 'City', value: state.city,
        options: cities.map((c) => ({ value: c.id, label: `${c.name}, ${c.country}` })),
        onSelect: (id) => { if (id !== state.city) setCity(id); },
      });
      const panel = document.querySelector('.gp-panel'), sel = panel && panel.querySelector('.gp-opt[aria-selected="true"]');
      if (sel) panel.scrollTop = sel.offsetTop - panel.clientHeight / 2 + sel.offsetHeight / 2;   // show the current city
    });
    $('#pl-minus').addEventListener('click', () => setDays(state.days - 1));
    $('#pl-plus').addEventListener('click', () => setDays(state.days + 1));
    $('#pl-budget').addEventListener('input', (e) => {
      const v = Number(e.target.value);
      if (v > 0) { state.budget = v / rate; state.perDay = null; }
    });
    $('#pl-budget').addEventListener('change', () => run());
    $('#pl-form').addEventListener('submit', (e) => { e.preventDefault(); $('#pl-budget').blur(); run(); });
    $('#pl-presets').addEventListener('click', (e) => {
      const b = e.target.closest('[data-perday]');
      if (!b) return;
      state.perDay = Number(b.dataset.perday);
      state.budget = state.perDay * state.days;
      run();
    });

    /* ---- the plan ---- */
    function run() {
      try { localStorage.setItem('rumbo:planner', JSON.stringify({ city: state.city, days: state.days, perDay: state.perDay, budget: state.budget })); } catch { /* private mode */ }
      try { history.replaceState(null, '', `${location.pathname}?city=${state.city}&days=${state.days}&budget=${Math.round(state.budget)}`); } catch { /* file:// */ }
      paintForm();
      render(buildPlan(state.city, state.days, state.budget));
    }

    function render(plan) {
      const city = TravelDB.city(state.city);
      document.title = `${dayWord(state.days)} in ${city.name} — Rumbo`;

      if (!plan.count) {
        $('#plan').innerHTML = `
          <div class="notice">
            <h2>${plan.poolSize ? 'That budget is too low for a plan' : 'No plan available yet'}</h2>
            <p>${plan.poolSize
              ? `The cheapest top-rated experience in ${esc(city.name)} starts at <b>${money(plan.cheapest)}</b> per person. Try a higher budget.`
              : `We don't have enough rated experiences in ${esc(city.name)} yet. Try another city.`}</p>
          </div>`;
        return;
      }

      const note = plan.reason === 'budget'
        ? `Your budget covers ${plan.count} experience${plan.count === 1 ? '' : 's'}. Raise it a little to fill the open slots with more top-rated ones.`
        : plan.reason === 'supply'
          ? `That's every top-rated experience we have for ${esc(city.name)} that fits${plan.openDays ? ` — ${plan.openDays === 1 ? 'one day is' : plan.openDays + ' days are'} left free to explore` : ''}. Try fewer days for a fuller plan.`
          : '';

      $('#plan').innerHTML = `
        <div class="trip-sum pl-sum">
          <div><b>${plan.count}</b>experience${plan.count === 1 ? '' : 's'} in ${dayWord(state.days)}</div>
          <div><b>${money(plan.total)}</b>per person · budget ${money(plan.budget, true)}</div>
          <div><b>${money(Math.max(0, plan.left))}</b>left over</div>
          <div><b>${plan.avgRating.toFixed(1)} ★</b>average rating</div>
          <button class="btn pl-save" id="pl-save" type="button">${App.ICON.heart}<span>Save plan to My trip</span></button>
        </div>
        ${note ? `<p class="pl-note">${note}</p>` : ''}
        ${plan.days.map((d, i) => dayHtml(d, i, city)).join('')}
        <p class="pl-fine">Prices are per person, "from" prices in USD shown in your currency, and may change. Plans use the best-rated experiences — weighed by how many travelers reviewed them.</p>`;

      $('#pl-save').addEventListener('click', (e) => savePlan(e.currentTarget, plan));
    }

    function dayHtml(d, i, city) {
      const date = dateOf(i);
      const meta = d.items.length
        ? `${date ? date + ' · ' : ''}${d.items.length} experience${d.items.length === 1 ? '' : 's'} · ${money(d.total)}`
        : `${date ? date + ' · ' : ''}Free day`;
      const body = d.items.length
        ? `<div class="grid pl-grid">${d.items.map((it) => `
            <div class="pl-slot"><span class="pl-slot__label">${it.slot}</span>${App.experienceCard(it.c.e)}</div>`).join('')}</div>`
        : `<div class="pl-free"><b>Nothing booked — wander at your own pace.</b>
             <span>Leave it open, or browse more things to do in ${esc(city.name)}.</span>
             <a class="btn btn--ghost" href="home.html?city=${city.id}#all">Browse experiences</a></div>`;
      return `<section class="pl-day"><div class="sec-head"><div><h2>Day ${i + 1}</h2><p>${esc(meta)}</p></div></div>${body}</section>`;
    }

    function savePlan(btn, plan) {
      if (btn.dataset.done) { location.href = 'my-trip.html'; return; }
      plan.days.forEach((d) => d.items.forEach((it) => { if (!fav.has(it.c.e.id)) fav.toggle(it.c.e.id); }));
      document.querySelectorAll('#plan [data-fav]').forEach((b) => b.classList.add('on'));
      btn.dataset.done = '1';
      btn.querySelector('span').textContent = 'Saved · View my trip';
    }

    run();
  });
})();
