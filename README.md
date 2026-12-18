# ✈️ Rumbo — Travel & Tours

[![CI](https://github.com/AbdallaYoussef006/Rumbo/actions/workflows/ci.yml/badge.svg)](https://github.com/AbdallaYoussef006/Rumbo/actions/workflows/ci.yml)

**Rumbo** is a web-based travel advisor: discover, compare and plan the best experiences in cities around the world, using real travel data from Headout — with photos, prices, ratings and locations.

Software Engineering course project · Nile University
Plain HTML / CSS / JavaScript

**Live demo:** https://abdallayoussef006.github.io/Rumbo/

---

## Run it

| How | Steps |
|---|---|
| **Quickest** | Download the repo and double-click `index.html` (the start screen). Everything works offline except sign-in. |
| **Like the live site** | VS Code → **Live Server** → open `index.html`. |
| **Live** | https://abdallayoussef006.github.io/Rumbo/ (GitHub Pages, from `main`). |

Keep the folder together — every page needs `css/`, `js/`, `data/` and `assets/` next to it.

**Compare with and without the visual effects:** add `?fx=off` to any page address (`?fx=on` brings them back).

---

## ✨ Features

| Feature | Where |
|---|---|
| Real travel database — countries, cities, places and experiences, with a query helper (filter, sort, search) | `data/`, `js/core/travelDB.js` |
| Start screen — Login · Browse as a Guest · Sign up, with a sign-in popup (email, Google, Apple — Firebase-ready) | `index.html`, `js/features/auth.js` |
| Glass header — city picker, live search, navigation, favourites | `js/components/header.js`, `city-picker.js`, `search.js` |
| Many languages and currencies, with price conversion | `js/core/locale.js`, `js/components/locale-picker.js` |
| Light / dark mode with the plane switch | `js/components/theme-switch.js` |
| Home page — hero photo, search bar with When / Guests / Filters, the city in pictures, rails, destinations | `home.html`, `js/pages/home.js` |
| Experience details — facts, features, map, booking box, similar experiences | `experience.html`, `js/pages/experience.js` |
| Favourites and **My trip** — saved experiences, cities and the total price | `js/components/favorites.js`, `js/pages/my-trip.js` |
| **Smart trip planner** — pick a city, days and a budget and get a day-by-day plan (morning, afternoon, evening) from the best-rated experiences | `planner.html`, `js/pages/planner.js` |
| **Cart and checkout** — guests and a date for each experience, promo codes, undo, then Details and a ticket-style confirmation. Demo payment with Visa, Mastercard, PayPal or Google Pay: nothing is charged and card numbers are never saved | `cart.html`, `js/features/cart.js`, `js/pages/cart.js` |
| **3D globe** — every city on a turning globe, zoom, grouped pins, and a plane that flies to the chosen city | `js/components/globe.js` |
| **Tilt cards** — cards lean toward the mouse with a moving shine | `js/components/tilt.js` |
| **Hero parallax** — the photo and the glass panel move at different depths | `js/components/parallax.js` |
| **Page transitions** — a card's photo grows into the experience page | `js/components/transitions.js` |
| **Liquid glass** — glass panels bend the photo behind them at their edges | `js/components/liquid-glass.js` |

---

## 🗺️ Where to find what

```
Rumbo/
├── index.html        Start screen (Login · Guest · Sign up)  ← start
├── home.html         Home page for a city
├── experience.html   One experience in detail (?id=…)
├── my-trip.html      Saved favourites and total price
├── planner.html      Smart trip planner
├── cart.html         Cart and demo checkout
├── about.html        About the project and the team
├── login.html, signup.html   Open the sign-in popup
│
├── css/
│   ├── main.css      ← every page loads this one
│   ├── base.css      Colours, fonts, dark theme, buttons
│   ├── components/   header · cards · globe · effects …
│   └── pages/        one file per page
│
├── js/
│   ├── core/         travelDB · locale · app · fx (effects switch)
│   ├── components/   header · search · cards · globe · tilt …
│   ├── features/     sign in / sign up (Firebase) · cart
│   └── pages/        one script per page
│
├── data/             The travel database
├── assets/           Photos, logos, backgrounds, payment logos
├── tests/            Automatic checks (GitHub Actions)
└── .github/workflows/  ci.yml — the Actions workflow
```

**Rule of thumb:** a page's look is in `css/pages/<page>.css`, its behaviour in `js/pages/<page>.js`. Anything shared by several pages lives in `components/`. Every file starts with a comment saying what it does.

---

## Automatic checks (GitHub Actions)

On every push and every pull request, GitHub Actions runs `.github/workflows/ci.yml`:

1. **JavaScript syntax check** — every `.js` file must load without errors.
2. **Tests** — `tests/travelDB.test.js` checks loading, filters, sorting, search and prices; `tests/features.test.js` checks search, filters, price conversion in every currency, the cart's prices and promo codes, broken saved data, and that every city has its hero photo.
3. **Linked files exist** — `tests/check-files.mjs` checks that every page and stylesheet only links to files that exist.

Run them yourself (Node.js 20+):

```bash
node --test tests/*.test.js
node tests/check-files.mjs
```

---

## 👥 Team

| Name | GitHub | Parts of Rumbo |
|---|---|---|
| Abdalla Youssef | [@AbdallaYoussef006](https://github.com/AbdallaYoussef006) | Travel database · design system · app core · header & footer · brand colours · HD photos · 3D globe · GitHub Actions |
| Kerlo Walaa | [@Kero100k](https://github.com/Kero100k) | Language & currency · light/dark mode · live search · glass city picker · page background · hero parallax · liquid glass |
| Moamen Awaad | [@ax15-storm](https://github.com/ax15-storm) | Cards & favourites · home page · hero photos · matching cards · glass popovers · tilt cards |
| Youssef Youssef | [@youssefheshmatyoussef](https://github.com/youssefheshmatyoussef) | Experience page · My trip · start screen & sign-in · about page · logo · page transitions |

---

## How we work on GitHub

- **One branch per feature or bug fix**, named after it (e.g. `live-search`, `globe`). Nothing is pushed straight to `main`.
- Every branch goes into `main` through a **pull request**, reviewed by a teammate.
- **Issues** report bugs and plan tasks; a pull request that fixes one says `Closes #<number>`.
- The **Project board** shows every task with its owner, priority, estimate, dates and status (Todo → In Progress → Done).
- **Milestones:** Phase 1 — Implementation baseline · Phase 2 — Features, testing and deployment.

---

## Accounts (Firebase)

Sign-in uses Firebase Authentication (free, no server). The setup steps are at the top of `js/features/firebase-config.js`. Until it is filled in, the popup explains that accounts aren't connected yet, and **Browse as a Guest** works fully.

---

## Credits

- Travel data and experience photos: [Headout](https://www.headout.com).
- Splash photo: Oia, Santorini (provided by the team) · home-page city photos generated for the project.
- Globe land outline: [Natural Earth](https://www.naturalearthdata.com) (public domain).
- Light/dark switch: by UI Library
- Sign in / Sign up form: by UI Library
