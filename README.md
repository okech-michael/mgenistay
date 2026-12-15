# Mgenistay

Mgenistay is an original housing platform for people settling into a new area. It helps renters compare homes and costs, contact owners, and keep track of viewing and rental requests. Owners can publish listings, respond to requests, and review provider-confirmed payment records.

**Status:** Capstone implementation; not deployed. There is no production database, Vercel project, or Stripe account configured. A Stripe test-mode integration is implemented, but no real payment has been processed.

## What’s here

- Responsive home search with area, rent, bedroom, availability, furnishing, and pet filters.
- Property pages with photos, owner contact context, amenities, availability, monthly rent, and deposit shown before a request.
- Guest saved homes stored in local storage; signed-in saved homes stored in PostgreSQL.
- Renter registration/sign-in, profile, viewing requests, status history, and secure checkout links.
- Owner onboarding, protected listing management, request decisions, and payment records limited to the owner’s listings.
- Stripe Checkout sessions created by the API, signature-verified webhooks, idempotency records, and explicit booking/payment transitions. Mgenistay does not store card details, hold funds, provide escrow, collect recurring rent, or pay out owners.
- Seed listings in six Nairobi areas, fictional `example.test` accounts with random unusable passwords, and no personal credentials.
- UN SDG 11 (Sustainable Cities and Communities) is reflected in the product’s focus on inclusive, welcoming neighbourhood access.

## Technology

- React 19, React Router 7, Vite 7, TypeScript
- NestJS 11, class-validator, JWT, bcryptjs, Stripe SDK
- PostgreSQL, Prisma 6
- Jest and Supertest
- Node.js 20.19.0 for local development (`.nvmrc`); the Vercel API service uses the `node` runtime, with Node.js 24.x selected separately in project settings.

## Run locally

Prerequisites: Node.js 20.19.0+, npm, and a running PostgreSQL database.

```powershell
npm install
Copy-Item api\.env.example api\.env
Copy-Item client\.env.example client\.env
```

Set `DATABASE_URL` in `api/.env` to your local PostgreSQL database and replace `JWT_SECRET` with a random value of at least 32 characters. Keep `API_GLOBAL_PREFIX` empty for local development. The client example points to the local API at `http://127.0.0.1:3001`.

Apply the committed migration and insert sample homes:

```powershell
npm run prisma:migrate --workspace @mgenistay/api
npm run prisma:seed --workspace @mgenistay/api
```

Start the services in separate terminals:

```powershell
npm run dev:api
npm run dev
```

The client runs at `http://localhost:5173`; the API health check is `http://127.0.0.1:3001/health`. Seeded owners do not have usable login credentials. Create a renter account, then use **List a home** to onboard an owner account.

## Schema decisions

`User` separates renter/owner roles; `Property` belongs to one owner and keeps images in `PropertyImage`; `SavedListing` uses a composite key; `Booking` tracks renter requests; `Payment` is attached to a booking; and `WebhookEvent` provides a unique provider-event key for idempotency. Amounts are integer KSh (KES). A payment can only confirm a booking after a verified paid Checkout event. Listing removal is blocked when booking history exists; owners can unpublish instead.

## Checks

```powershell
npm run build
npm test --workspace @mgenistay/api
npm run test:e2e --workspace @mgenistay/api
```

The API tests cover booking/payment transitions, webhook signature verification and replay idempotency, renter/owner access, DTO validation, and HTTP behavior.

## Screenshots

Genuine screenshots of the local seeded UI are captured from the running app; they are not deployment screenshots.

![Mgenistay home and search page](docs/screenshots/home.png)

![Mgenistay home details and costs](docs/screenshots/property-detail.png)

## Submission report

See [`CAPSTONE_REPORT.md`](CAPSTONE_REPORT.md) for the full project report, including problem definition, SDG alignment, system architecture, data model, security, testing evidence, limitations and individual contribution.

## Deployment

Deployment has **not** been performed. See [`DEPLOYMENT.md`](DEPLOYMENT.md) for the Vercel service setup, PostgreSQL migration/seed steps, and Stripe test-mode configuration. Database credentials, JWT signing key, Stripe test keys, a Stripe webhook secret, and Vercel account access must be supplied by the deployer.

## API reference

See [`api/README.md`](api/README.md) for endpoint details and [`docs/postman_collection.json`](docs/postman_collection.json) for an importable Postman collection.
