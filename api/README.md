# Mgenistay API

NestJS REST API backed by PostgreSQL/Prisma. The local API listens on port `3001` with an empty global prefix; set `API_GLOBAL_PREFIX=api` for the Vercel service. Request DTOs are validated with `class-validator`, unknown properties are rejected, and owner endpoints use the JWT role from the signed token rather than a browser-supplied owner ID.

## Setup

From the repository root, copy `api/.env.example` to `api/.env`, set `DATABASE_URL` and a random `JWT_SECRET` (at least 32 characters), then run:

```powershell
npm install
npm run prisma:migrate --workspace @mgenistay/api
npm run prisma:seed --workspace @mgenistay/api
npm run dev:api
```

The migration is committed under `prisma/migrations/`. The seed is idempotent and inserts fictional Nairobi sample listings. It uses `example.test` owner emails and random, unrecorded password hashes; these are not demo login accounts.

## Routes

All routes are relative to the configured prefix. JSON errors use Nest’s HTTP exception format.

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | Health response |
| POST | `/auth/register` | Public | Create a renter account |
| POST | `/auth/login` | Public | Issue a JWT |
| GET | `/auth/me` | Signed-in | View account profile |
| POST | `/auth/owner-onboarding` | Signed-in | Promote own renter profile to owner; returns refreshed JWT |
| GET | `/properties` | Public | Paginated search: `location`, `minRent`, `maxRent`, `bedrooms`, `availableFrom`, `furnished`, `petsAllowed`, `page`, `limit` |
| GET | `/properties/:id` | Public | Published property detail |
| GET | `/saved` | Signed-in | Read saved listings |
| POST | `/saved/:propertyId` | Signed-in | Save a published listing |
| DELETE | `/saved/:propertyId` | Signed-in | Remove saved listing |
| POST | `/properties/:propertyId/requests` | Renter | Request a viewing/rental conversation |
| GET | `/requests/mine` | Signed-in renter | View request and payment history |
| GET | `/owner/properties` | Owner | List own homes |
| POST | `/owner/properties` | Owner | Create a draft |
| PATCH | `/owner/properties/:id` | Owner | Update own listing or publish/unpublish |
| DELETE | `/owner/properties/:id` | Owner | Remove own listing if there is no booking history |
| GET | `/owner/requests` | Owner | Requests for own listings |
| PATCH | `/owner/requests/:id` | Owner | Accept or decline a pending request |
| GET | `/owner/payments` | Owner | Payment records for own listings |
| POST | `/payments/:bookingId/checkout` | Renter | Create Stripe Checkout for deposit or first-month rent |
| POST | `/payments/webhook` | Stripe signature | Verify raw-body signature and idempotently update payment/booking |

List routes return pagination metadata. Public property responses include owner display name and property details; private account information is returned only to the authenticated user or the listing’s owner where relevant.

## Booking and payment lifecycle

`REQUESTED` can become `ACCEPTED`, `DECLINED`, or `CANCELLED`. An accepted request enters `PAYMENT_PENDING` only when the renter starts Checkout. A booking moves to `CONFIRMED` only on a verified provider event whose Checkout session reports `payment_status=paid`. Failed/expired sessions return the booking to `ACCEPTED`; duplicate provider event IDs are persisted in `WebhookEvent` and do not replay updates.

Amounts are stored as integer Kenyan shillings. Checkout supports a one-time deposit or first-month payment. If Stripe credentials are missing, the endpoint responds with `503`; no fake successful transaction is generated. Raw card numbers and CVCs never pass through the API.

## Commands

```powershell
npm run build --workspace @mgenistay/api
npm test --workspace @mgenistay/api
npm run test:e2e --workspace @mgenistay/api
npm run prisma:generate --workspace @mgenistay/api
npm run prisma:migrate --workspace @mgenistay/api
npm run prisma:seed --workspace @mgenistay/api
```
