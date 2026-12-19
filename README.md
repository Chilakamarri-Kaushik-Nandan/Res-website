# NANDU — Restaurant Website

Full-stack website for NANDU, a Hyderabadi heritage kitchen.
Real address, phone, email, hours and FSSAI number are marked fields
([ADDRESS], [PHONE], [EMAIL], [HOURS], [FSSAI NO.]) to fill in before go-live. Guests browse the live menu, order from their table by scanning a
QR code, track their order, and book tables; the kitchen manages everything
from a built-in dashboard.

**Stack:** React + Vite · Node + Express · MongoDB (Mongoose)
**Design:** Vintage Hyderabadi heritage (Site version 55) — one continuous
cream page `#F3E2BC`, espresso `#3B2314`, burgundy `#8F261B`, antique gold
`#D2AC75`; Yuji Syuku display type, Cormorant Garamond body copy, Poppins
in the menu cards. Coded hero over the text-free heritage illustration.

## Features

- Live menu from the API — category tabs, search, veg-only filter,
  sold-out states, photo cards with spice and signature markers
- Open/closed status computed from opening hours
- QR scan & order: printable per-table QR codes (`/?table=5#menu`),
  orders tagged by table, guest-side order tracking with live status
- Table reservations with confirmation workflow
- Kitchen panel at `/#admin`: today's orders and revenue, order lifecycle
  (placed → preparing → ready → completed), reservation confirm/cancel,
  and full menu management (add dishes, mark sold out, delete)
- Prices and GST always calculated on the server

## Project structure

```
client/                 React frontend
  src/
    App.jsx             Page composition and guest flows
    components/         Reveal, Counter, QrCodes, AdminDashboard
    hooks/              useReveal (scroll animations)
    services/api.js     API client
    data/menu.js        Offline fallback menu
server/                 Express API
  src/
    routes/             menu, orders, reservations, restaurant, admin
    models/             MenuItem, Order, Reservation
    data/               House menu + restaurant profile
    seed.js             Seeds the menu into MongoDB
render.yaml             Render deployment blueprint
Dockerfile              Container deployment
```

## Run locally

Node.js 18+ required.

```bash
npm run install:all
npm run dev            # site on :5173, API on :5000
```

Without `MONGODB_URI` the API serves the house menu and keeps orders and
reservations in memory — handy for development. For production data, copy
`.env.example` to `server/.env`, set your MongoDB Atlas URI and an
`ADMIN_KEY`, then run `npm run seed`.

## API

| Method | Route                     | Notes                                          |
|--------|---------------------------|------------------------------------------------|
| GET    | `/api/restaurant`         | Profile and open status                        |
| GET    | `/api/menu`               | `?category=&veg=true&search=`                  |
| POST   | `/api/orders`             | `{ tableNumber?, items: [{slug, quantity}] }`  |
| GET    | `/api/orders/:id`         | Guest order tracking                           |
| POST   | `/api/reservations`       | Table booking                                  |
| GET    | `/api/admin/stats`        | Dashboard numbers (admin key)                  |
| PATCH  | `/api/orders/:id/status`  | Kitchen order lifecycle (admin key)            |
| POST/PATCH/DELETE | `/api/menu[/:slug]` | Menu management (admin key)              |

Admin routes expect the `x-admin-key` header when `ADMIN_KEY` is set.

## Deploy

**Render:** push to GitHub → New → Blueprint (uses `render.yaml`).
Set `MONGODB_URI` and `ADMIN_KEY` in the environment tab.
The server hosts the built frontend and API as one service.

**Docker:** `docker build -t nandu . && docker run -p 5000:5000
-e MONGODB_URI=... -e ADMIN_KEY=... nandu`

**Split hosting:** deploy `server/` as the API and `client/` as a static
site (`npm run build`, output `dist`), set `VITE_API_URL` on the frontend
and `CLIENT_URL` on the server.

## Rebranding

Restaurant name, address, phone, hours: `server/src/data/restaurant.js`
(or env vars). Menu: kitchen panel, or `server/src/data/menuItems.js`
followed by `npm run seed`. Colours: CSS variables in
`client/src/styles.css`. Table QR codes: open the site, scroll to
"Table QR codes", enter the live address, print.
