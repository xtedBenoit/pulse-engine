# PulseEngine — Headless, Modular Commerce API for African Merchants

PulseEngine is a **multi-tenant B2B API** that gives small merchants in West Africa (Togo, Benin, Côte d'Ivoire, Senegal…) the building blocks of online commerce **à la carte**: mobile-money payments, live stock availability, order tracking and WhatsApp/SMS notifications. A merchant keeps their existing website and activates only the modules they need.

Built with **Node.js, TypeScript, Express**, with a **PostgreSQL** schema designed for production, a drop-in JavaScript SDK and a merchant dashboard.

![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-schema-4169E1?logo=postgresql&logoColor=white)
![Tests](https://img.shields.io/badge/acceptance%20tests-8%20passing-brightgreen)

---

## The problem

Local merchants are stuck between two extremes:

- **All-in-one platforms** (Shopify, Wix…) force them to rebuild their whole site, are poorly adapted to local payment methods (T-Money, Flooz) and charge for features they don't use.
- **Manual work on WhatsApp:** sending a phone number to receive a mobile-money transfer, checking by hand that it arrived, writing orders in a notebook, answering "is this dish still available?" all day.

PulseEngine sits in between: **independent services, consumed through an API**, that plug into any website.

## Modules

```text
                              PULSE ENGINE
                                   │
          ┌────────────────┬───────┴────────┬────────────────┐
          ▼                ▼                ▼                ▼
      PulsePay        PulseEvents      PulseStock       PulseNotify
   Mobile-money &    Order / booking   Live product     WhatsApp & SMS
   card checkout      lifecycle +      availability     transactional
   + webhooks         public tracking                    messages
```

| Module | What it does | Typical user |
|---|---|---|
| **PulsePay** | Creates hosted checkout sessions (T-Money, Flooz, card) and reconciles payment webhooks | A trainer selling an e-book, a fashion shop, a ticketing site |
| **PulseEvents** | Ingests orders or reservations and moves them through a status lifecycle, with a public tracking link and an audit trail | A restaurant, a laundry, a hair salon |
| **PulseStock** | Marks a product as available or sold out in one call, so every channel stops offering it instantly | A bakery, a restaurant, a clothing shop |
| **PulseNotify** | Sends transactional WhatsApp or SMS messages | Any merchant |

Each module works **standalone** or **combined**: a merchant subscribed only to `payments` gets `403` on the other modules.

## Architecture

```mermaid
flowchart TD
    Site["Merchant website"] -->|pulse.js SDK| API["Express API /api/v1"]
    Dash["Merchant dashboard"] --> API

    subgraph "PulseEngine core"
        API --> Auth["requireApiKey<br/>X-Pulse-Api-Key → tenant"]
        Auth --> Guard["requireModule(name)<br/>subscription check"]
        Guard --> Pay["PulsePay"]
        Guard --> Events["PulseEvents"]
        Guard --> Stock["PulseStock"]
        Guard --> Notify["PulseNotify"]
    end

    Pay -.->|planned| Gateway["PayGate / FedaPay"]
    Notify -.->|planned| WA["WhatsApp Cloud API"]
    Pay & Events & Stock --> DB[("PostgreSQL<br/>(schema in migrations/)")]
```

**Request pipeline:** JSON parsing → `requireApiKey` (identifies the merchant, i.e. the tenant) → `requireModule('…')` (checks the merchant has activated that module) → module router → centralised error handler.

### Payment flow

```mermaid
sequenceDiagram
    participant Site as Merchant site
    participant API as PulseEngine API
    participant Customer
    participant Gateway as Payment provider

    Site->>API: POST /api/v1/payments/create (SDK)
    API-->>Site: checkoutUrl
    Site->>Customer: redirect to hosted checkout
    Customer->>Gateway: pays with T-Money / Flooz / card
    Gateway->>API: POST /api/v1/payments/webhook
    API->>API: session PENDING → PAID
```

### Order lifecycle (PulseEvents)

`CREATED → CONFIRMED → PREPARING → READY → DELIVERED` (or `CANCELLED`). Every transition is recorded with the previous status, the new status, the actor (`MERCHANT`, `CUSTOMER`, `SYSTEM`) and a timestamp. Customers follow their order through a public, unguessable tracking token.

## Database design (PostgreSQL)

The production schema lives in [`migrations/001_initial_schema.sql`](migrations/001_initial_schema.sql):

| Table | Role | Notable design choices |
|---|---|---|
| `businesses` | Tenants (merchants) | Unique `api_key` and `slug`; `active_modules` as `JSONB`; per-merchant currency (`XOF` by default) |
| `payment_sessions` | PulsePay transactions | `NUMERIC(12,2)` amounts; provider + provider transaction ID for reconciliation; `JSONB` metadata |
| `stock_items` | PulseStock inventory | `UNIQUE (business_id, ref)`; nullable quantity for "manual sold-out" items; low-stock threshold |
| `business_events` | Orders and reservations | Optional link to a payment session (`ON DELETE SET NULL`); unique `tracking_token` |
| `event_transitions` | Audit log of status changes | One row per transition, with actor and note |

Every tenant-owned table references `businesses(id) ON DELETE CASCADE`, and indexes cover the hot paths: API-key lookup, per-tenant listings, `(business_id, ref)` stock checks and tracking-token lookups.

## API reference

Authenticated routes need the `X-Pulse-Api-Key` header. A Postman collection ([`PulseEngine.postman_collection.json`](PulseEngine.postman_collection.json)) and a [`requests.http`](requests.http) file are included.

| Method | Route | Access |
|---|---|---|
| `GET` | `/health` | Public |
| `POST` | `/api/v1/auth/register` · `/api/v1/auth/login` | Public |
| `GET` | `/api/v1/auth/me` | API key |
| `POST` | `/api/v1/payments/create` | `payments` module |
| `GET` | `/api/v1/payments` · `/api/v1/payments/:id` | `payments` module |
| `GET` | `/api/v1/payments/public/:id` | Public (checkout page) |
| `POST` | `/api/v1/payments/webhook` | Payment provider |
| `POST` / `GET` | `/api/v1/events` | `events` module |
| `PATCH` | `/api/v1/events/:id/status` | `events` module |
| `GET` | `/api/v1/events/public/track/:token` | Public (customer tracking) |
| `GET` | `/api/v1/stock/check` · `/api/v1/stock` | `stock` module |
| `PATCH` | `/api/v1/stock/toggle` | `stock` module |
| `POST` | `/api/v1/notifications/send` | `notifications` module |

More detail: [`ARCHITECTURE.md`](ARCHITECTURE.md) and the per-module READMEs in `src/modules/*/`.

## JavaScript SDK

Merchants integrate with a single script tag:

```html
<script src="https://<your-pulse-host>/pulse.js"></script>
<script>
  Pulse.init({ apiKey: "pk_live_…" });
  Pulse.pay({ /* amount, description, customer */ });   // PulsePay checkout
  Pulse.checkStock("burger_classic");                  // PulseStock availability
  Pulse.createEvent({ /* order details */ });          // PulseEvents order
</script>
```

## Getting started

```bash
git clone https://github.com/xtedBenoit/pulse-engine.git
cd pulse-engine
npm install
cp .env.example .env
npm run dev          # http://localhost:4000
```

Open `http://localhost:4000/dashboard` for the merchant dashboard. Demo API keys: `pk_live_chezbrim` (all modules) and `pk_live_standalone_merchant` (payments only).

```bash
npm test             # 8 acceptance tests (node:test)
npm run build && npm start
```

A [`Dockerfile`](Dockerfile) and a [`render.yaml`](render.yaml) blueprint (with a `/health` check) are provided for deployment.

## Testing

The 8 automated acceptance tests map to the test plan in [`TEST_CASES_ACCEPTANCE.md`](TEST_CASES_ACCEPTANCE.md): health check, API-key rejection (missing and invalid keys), standalone payment session, payment webhook reconciliation, stock check and sold-out toggle, order ingestion and status transition, merchant registration with à-la-carte modules.

## Project status

PulseEngine is a **working MVP**. Being explicit about what is and isn't production-ready:

| Area | Current state | Next step |
|---|---|---|
| Storage | In-memory stores for demo and tests | Wire the PostgreSQL schema (Supabase) behind repository interfaces |
| Payments | Webhook flow simulated | Integrate PayGate / FedaPay and verify webhook signatures |
| Notifications | Messages logged, not sent | Connect WhatsApp Cloud API / an SMS provider |
| Merchant auth | Demo credentials | Password hashing (argon2/bcrypt), hashed API keys, key rotation |
| Hardening | — | Rate limiting per merchant, idempotency keys on payment creation |

## Tech stack

Node.js · TypeScript (NodeNext modules) · Express · PostgreSQL / Supabase (schema) · Vanilla JS SDK · TailwindCSS dashboard · `node:test` · Docker · Render

## Author

**Ekoue Teddy Junior Amaïzo** — Backend Engineer · [GitHub](https://github.com/xtedBenoit) · [LinkedIn](https://www.linkedin.com/in/ekou%C3%A9-teddy-junior-ama%C3%AFzo-4568a7282/)
