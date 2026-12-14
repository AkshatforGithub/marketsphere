# MarketSphere

A multi-vendor marketplace. Sellers manage their catalog and stock. Customers browse, add items to a cart, check out, pay, track orders, request returns and leave reviews. Admins handle refunds and see seller settlements.

Built with Next.js (App Router, TypeScript, Tailwind) and PostgreSQL.

**Live:** https://marketsphere-phi.vercel.app

## Features

- **Catalog**: search, category filter, product pages with variants (SKUs) and reviews
- **Cart and checkout**: stock is checked and taken inside one database transaction, and discount codes have usage limits
- **Last item protection**: SKU rows are locked during checkout, so if two customers buy the last unit at the same time, only one order goes through
- **Payments (sandbox)**: each payment event has an id and is applied once, so a repeated event never pays an order twice
- **Order flow**: placed → paid → shipped → delivered → return requested → refunded (orders can also be cancelled before payment)
- **Refunds**: one refund per order, and refunded or cancelled items go back into stock
- **Seller portal**: add products, edit price and stock of your own products only
- **Admin report**: totals plus gross sales, 10% commission and payout per seller
- **Shopping assistant**: ask in plain language ("something warm under $30"). It searches the catalog and shows which products the answer is based on. With an AI Gateway key it writes the answer with a model.
- **Race demo** (`/race`): runs two simultaneous checkouts for the last item and sends a duplicate payment event

## Users

The app opens on a **Choose who you are** screen with five demo accounts: Alice and Bob (customers), Northwind Goods and Urban Threads (sellers), and Admin. Each role lands on its own home page:

- customer: Shop
- seller: My catalog
- admin: Report

Use the user pill in the top bar to switch. The API scopes every request to the selected user: customers see their own orders, and sellers edit only their own products.

## Run locally

```bash
npm install
cp .env.example .env.local   # set DATABASE_URL (Postgres, e.g. Neon)
npm run db:setup             # create tables and load sample data
npm run dev                  # http://localhost:3000
```

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string |
| `AI_GATEWAY_API_KEY` | optional, model answers for the assistant |
| `AI_MODEL` | optional, defaults to `openai/gpt-5-mini` |
| `AI_ENABLED` | set to `false` to turn the assistant off |

## Tests

```bash
npm test
```

Unit tests cover pricing, discounts, commission, order status rules and the assistant helpers. When `DATABASE_URL` is set, database tests also run:

- concurrent last-item checkout
- duplicate payment events
- double refunds
- one-use discount codes
- seller isolation
- invalid status changes

The database tests reset the data to the seed.

## API

| Method | Path | Who |
| --- | --- | --- |
| GET | `/api/health` | anyone |
| GET | `/api/products?q=&category=` | anyone |
| GET | `/api/products/:id` | anyone |
| POST | `/api/products` | seller |
| POST | `/api/products/:id/reviews` | customer (after delivery) |
| GET/POST | `/api/cart` | customer |
| POST | `/api/checkout` | customer |
| GET | `/api/orders` | everyone, scoped to the selected user |
| POST | `/api/orders/:id/pay` `{ eventId }` | customer |
| POST | `/api/orders/:id/status` `{ to }` | customer / seller / admin |
| POST | `/api/orders/:id/refund` | admin |
| GET | `/api/seller/products` | seller |
| PATCH | `/api/skus/:id` | seller (own products) |
| GET | `/api/admin/report` | admin |
| POST | `/api/assistant` `{ question }` | anyone |

The selected user is sent in the `x-demo-user` header. Errors look like `{ "error": { "code": "OUT_OF_STOCK", "message": "..." } }`.

## Project structure

```
app/            pages and API routes
lib/services/   catalog, cart, orders, seller, admin, reviews
lib/            db pool, pricing, order status rules, assistant
db/             schema.sql and seed.sql
tests/          vitest tests
```
