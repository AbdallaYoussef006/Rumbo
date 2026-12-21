# ✈️ Rumbo — Travel & Tours

[![CI](https://github.com/AbdallaYoussef006/Rumbo/actions/workflows/ci.yml/badge.svg)](https://github.com/AbdallaYoussef006/Rumbo/actions/workflows/ci.yml)

**Rumbo** is a web-based travel advisor: discover, compare and plan the best experiences in cities around the world, using real travel data from Headout — with photos, prices, ratings and locations.

Software Engineering course project · Nile University
Plain HTML / CSS / JavaScript

**Live web:** https://rumbo-travel.pages.dev  ·  also on GitHub Pages: https://abdallayoussef006.github.io/Rumbo/

---

## Run it

| How | Steps |
|---|---|
| **Live** | https://rumbo-travel.pages.dev (Cloudflare Pages) or https://abdallayoussef006.github.io/Rumbo/ (GitHub Pages) — both update from `main`; no server there, so accounts are saved in the browser. |

Keep the folder together — every page needs `css/`, `js/`, `data/` and `assets/` next to it.

**Compare with and without the visual effects:** add `?fx=off` to any page address (`?fx=on` brings them back).

---

## ✨ Features

| Feature | Where |
|---|---|
| Real travel database — countries, cities, places and experiences, with a query helper (filter, sort, search) | `data/`, `js/core/travelDB.js` |
| Start screen — Login · Browse as a Guest · Sign up, with a sign-in popup | `index.html`, `js/features/auth.js` |
| **Accounts** — sign up, sign in (with Remember me) and log out; accounts and bookings are saved in `data/accounts.json` by the Rumbo server | `server.js`, `js/features/accounts.js` |
| Glass header — city picker, live search, navigation, favourites | `js/components/header.js`, `city-picker.js`, `search.js` |
| Many languages and currencies, with price conversion | `js/core/locale.js`, `js/components/locale-picker.js` |
| Light / dark mode with the plane switch | `js/components/theme-switch.js` |
| Home page — hero photo, search bar with When / Guests / Filters, the city in pictures, rails, destinations | `home.html`, `js/pages/home.js` |
| Experience details — facts, features, map, booking box, similar experiences | `experience.html`, `js/pages/experience.js` |
| Favourites and **My trip** — saved experiences, cities and the total price | `js/components/favorites.js`, `js/pages/my-trip.js` |
| **Smart trip planner** — pick a city, days and a budget and get a day-by-day plan (morning, afternoon, evening) from the best-rated experiences | `planner.html`, `js/pages/planner.js` |
| **Cart and checkout** — guests and a date for each experience, promo codes, undo, then Details and a ticket-style confirmation. Demo payment with Visa, Mastercard, PayPal or Google Pay: nothing is charged and card numbers are never saved. You sign in before checking out | `cart.html`, `js/features/cart.js`, `js/pages/cart.js` |
| **My bookings** — every booking of the account: totals, next trip, Upcoming / Past / All, and what was booked, for when, for how many and how it was paid | `bookings.html`, `js/pages/bookings.js` |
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
├── bookings.html     My bookings — the account's booking history
├── about.html        About the project and the team
├── login.html, signup.html   Open the sign-in popup
├── server.js         Runs the site and saves accounts + bookings (node server.js)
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
│   ├── features/     accounts · sign-in popup · cart
│   └── pages/        one script per page
│
├── docs/             SRS and UML diagrams
├── data/             The travel database (+ accounts.json, made by server.js)
├── assets/           Photos, logos, backgrounds, payment logos
├── tests/            Automatic checks (GitHub Actions)
└── .github/workflows/  ci.yml — the Actions workflow
```

**Rule of thumb:** a page's look is in `css/pages/<page>.css`, its behaviour in `js/pages/<page>.js`. Anything shared by several pages lives in `components/`. Every file starts with a comment saying what it does.

---

## Automatic checks (GitHub Actions)

On every push and every pull request, GitHub Actions runs `.github/workflows/ci.yml`:

1. **JavaScript syntax check** — every `.js` file must load without errors.
2. **Tests** — `tests/travelDB.test.js` checks loading, filters, sorting, search and prices; `tests/features.test.js` checks search, filters, price conversion in every currency, the cart's prices and promo codes, broken saved data, and that every city has its hero photo; `tests/accounts.test.js` checks sign up, sign in, sign out and bookings without the server; `tests/server.test.js` starts `server.js` and checks that accounts and bookings are saved in the JSON file, come back when signing in from another browser, survive a restart, and that the file is never served.
3. **Linked files exist** — `tests/check-files.mjs` checks that every page and stylesheet only links to files that exist.

Run them yourself (Node.js 20+):

```bash
node --test tests/*.test.js
node tests/check-files.mjs
```

---

## 📄 Documents

| Document | File |
|---|---|
| Software Requirements Specification (SRS) | [docs/SRS.pdf](docs/SRS.pdf) |
| UML diagrams — use case, 2 class, 4 sequence (all in one PDF) | [docs/uml/Rumbo-UML-Diagrams.pdf](docs/uml/Rumbo-UML-Diagrams.pdf) |

<details>
<summary>See the UML diagrams</summary>

![Use case diagram](docs/uml/use-case.png)
![Class diagram A — travel data, planner and favourites](docs/uml/class-a-travel-data.png)
![Class diagram B — cart, orders, accounts and server](docs/uml/class-b-cart-accounts-server.png)
![Sequence diagram — sign in and sign up](docs/uml/seq-sign-in.png)
![Sequence diagram — cart, checkout and booking](docs/uml/seq-checkout.png)
![Sequence diagram — smart trip planner](docs/uml/seq-trip-planner.png)
![Sequence diagram — live search and experience page](docs/uml/seq-search-experience.png)

</details>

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

## Deployment

Every merge into `main` goes live by itself — nothing to upload by hand:

| Where | Address | How |
|---|---|---|
| **Cloudflare Pages** | https://rumbo-travel.pages.dev | Cloudflare is connected to this repo and publishes `main` on every push (no build step). |
| **GitHub Pages** | https://abdallayoussef006.github.io/Rumbo/ | Settings → Pages → *Deploy from a branch* → `main` / root. |

Before that, **GitHub Actions** runs the checks (syntax, tests, linked files) on every push and pull request. Both hosts serve the website files only; to keep accounts in `data/accounts.json`, run `node server.js`.

---

## Accounts and bookings

`server.js` (plain Node, nothing to install) serves the website and a small API that `js/features/accounts.js` uses. Everything is kept in **`data/accounts.json`**:

```json
{
  "version": 1,
  "users":    [ { "name": "…", "email": "…", "salt": "…", "hash": "…", "createdAt": "…" } ],
  "bookings": { "email": [ { "id": "RB-…", "items": [ … ], "totals": { … }, "payment": { … } } ] },
  "sessions": { "…": { "email": "…", "createdAt": "…" } }
}
```

- **Passwords are never saved** — only a PBKDF2-SHA-256 hash with a random salt. Sign-in tokens are saved hashed too, and expire after 30 days.
- Card payments keep only the brand and the last 4 digits.
- The server never sends `data/accounts.json` (or `server.js`) to browsers, and `.gitignore` keeps it out of the repo.
- You must sign in before checking out; each booking is saved to the account and shown on **My bookings**.
- Without the server (the live sites, Live Server, opening the files) the same features work, but the data is saved in that browser only.

| API | Does |
|---|---|
| `POST /api/signup` · `POST /api/signin` | create an account / sign in → the account, a token and its bookings |
| `GET /api/me` | the signed-in account and its bookings |
| `POST /api/bookings` | save a booking to the signed-in account |
| `POST /api/signout` | end the sign-in |

---

## Credits

- Travel data and experience photos: [Headout](https://www.headout.com).
- Splash photo: Oia, Santorini (provided by the team) · home-page city photos generated for the project.
- Globe land outline: [Natural Earth](https://www.naturalearthdata.com) (public domain).
- Light/dark switch: by UI Library
- Sign in / Sign up form: by UI Library
