# Mgenistay: Housing Search and Rental Request Platform

## Capstone Project Report

**Project name:** Mgenistay
**Project type:** Full-stack housing platform
**Primary colour and visual theme:** Blue, with warm neutral surfaces
**Technology:** React, React Router, Vite, NestJS, PostgreSQL, Prisma, JWT, bcrypt, Stripe Test Mode
**Document status:** Submission report reflecting the repository as implemented
**Report date:** 15 December 2026

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Problem Definition](#2-problem-definition)
3. [Project Objectives](#3-project-objectives)
4. [UN SDG 11 Alignment](#4-un-sdg-11-alignment)
5. [Scope and User Groups](#5-scope-and-user-groups)
6. [Methodology and System Development](#6-methodology-and-system-development)
7. [Technology Architecture](#7-technology-architecture)
8. [User Experience and Interface](#8-user-experience-and-interface)
9. [Data Design](#9-data-design)
10. [API Design](#10-api-design)
11. [Authentication and Authorisation](#11-authentication-and-authorisation)
12. [Booking and Payment Workflows](#12-booking-and-payment-workflows)
13. [Security and Data Protection](#13-security-and-data-protection)
14. [Testing and Quality Assurance](#14-testing-and-quality-assurance)
15. [Deployment and Hosting](#15-deployment-and-hosting)
16. [Validation Evidence](#16-validation-evidence)
17. [Limitations](#17-limitations)
18. [Future Enhancements](#18-future-enhancements)
19. [Results and Conclusions](#19-results-and-conclusions)
20. [Individual Contribution](#20-individual-contribution)
21. [Repository and Submission Evidence](#21-repository-and-submission-evidence)

---

## 1. Executive Summary

Mgenistay is an original full-stack housing platform designed for people who are moving to a new city or neighbourhood. It provides practical property discovery, useful listing information, transparent monthly and deposit costs, saved listings, viewing or rental requests, owner management, and a provider-backed one-time payment flow.

The implementation uses React and Vite for the client, React Router for navigation, NestJS and TypeScript for the API, PostgreSQL and Prisma for persistence, JWT and bcrypt for authentication, Jest and Supertest for testing, and Stripe Checkout in test mode for one-time payments. The repository includes one-project Vercel configuration for a NestJS API service and a React client service.

The main product result is a complete user workflow:

1. A renter searches by location, rent, bedrooms, availability, furnishing, and pet acceptance.
2. The renter opens a listing to review description, photos, amenities, costs, availability and owner context.
3. A guest can save homes locally. A signed-in renter can save and retrieve homes through the API.
4. A renter registers, signs in, creates a viewing or rental request, and reviews request history.
5. An owner is onboarded, creates and manages property listings, and makes decisions on incoming requests.
6. After an owner accepts a request, an agreed deposit or first-month payment is displayed clearly.
7. Stripe Checkout is created on the server; a signed Stripe webhook is required to confirm success.
8. The booking becomes confirmed only after provider confirmation and not merely from a browser redirect.

The platform is aligned with **UN Sustainable Development Goal 11: Sustainable Cities and Communities** because it promotes informed neighbourhood choice, accessible housing information and transparent participation in local rental markets.

No live URL or successful production deployment is claimed in this report. Vercel and Stripe account credentials must be supplied separately, and the database must be migrated and seeded before production use.

---

## 2. Problem Definition

People moving into a new area often face incomplete listings, inconsistent cost information, unfamiliar neighbourhood names, weak ownership information, and uncertain communication between renters and owners. These problems can make a housing search stressful and can lead to rushed decisions or avoidable misunderstandings.

Mgenistay addresses the problem with a consistent rental-listing and workflow model. The application makes rent and deposit costs visible, allows filters to reflect practical needs, preserves saved searches locally or through an account, records request progress, and separates renter and owner responsibilities.

The project does not claim to solve every housing-market problem. It is a focused capstone implementation for discovery, communication, listing management and a secure test payment handoff. It does not implement escrow, recurring rent collection, real owner payouts, property inspection, identity verification or legal tenancy agreements.

---

## 3. Project Objectives

The project objectives are:

- Create a responsive and welcoming housing-search experience.
- Provide practical search and filtering for location, budget, bedrooms, availability, furnished status and pet acceptance.
- Present complete listing details including costs, amenities, images, availability and owner context.
- Support guest saved listings and account-based saved listings.
- Provide renter registration, authentication, profile access and request history.
- Provide owner onboarding and protected dashboard operations.
- Prevent owners from viewing or modifying listings, requests or payments belonging to another owner.
- Validate API and client input instead of trusting browser-provided values.
- Implement explicit booking and payment states.
- Verify Stripe webhook signatures and prevent duplicate webhook events from repeating updates.
- Provide loading, empty, validation, error and confirmation states.
- Add automated unit and HTTP tests for the most important business rules.
- Provide reproducible local setup, database migrations, seed data and deployment instructions.
- Keep credentials outside source control and never store raw card details.

---

## 4. UN SDG 11 Alignment

Mgenistay supports **UN SDG 11: Sustainable Cities and Communities** through the following implementation choices:

- **Inclusive access:** the interface uses plain language and clear next steps for users unfamiliar with an area.
- **Neighbourhood discovery:** listings are grouped by city and neighbourhood and can be discovered through location search.
- **Housing information:** monthly rent, deposits, bedroom and bathroom counts, furnishing, pets and availability are visible before action.
- **Reduced uncertainty:** requests have explicit states instead of informal, untracked conversations.
- **Responsible digital housing:** ownership restrictions ensure that property management is scoped to the owner account.
- **Trust and transparency:** payment purpose and amount are presented before redirecting to Stripe.
- **Sustainable user experience:** direct navigation and reusable listing components support efficient, reliable access to housing information.

The SDG alignment is a product principle rather than a claim that the software by itself achieves the full SDG. It informs information quality, accessibility and trust within the system.

---

## 5. Scope and User Groups

### 5.1 Renter

The renter is the principal discovery user. A renter can:

- Browse published properties.
- Search and filter homes.
- View listing details and costs.
- Save listings as a guest or signed-in user.
- Register or sign in.
- View profile information.
- Request a viewing or rental conversation.
- View request status and history.
- Start test-mode Checkout after an accepted request.

### 5.2 Property owner

The owner is the listing and response user. An owner can:

- Promote an authenticated renter account to the owner role.
- Create draft listings.
- Add photos, descriptions, amenities and availability.
- Update, publish or unpublish listings.
- Remove listings that have no booking history.
- Review and decide on requests for owned listings.
- Review payment records associated with owned listings.

### 5.3 System

The API is responsible for:

- Password and account processing.
- JWT issuance and verification.
- Database queries and pagination.
- Ownership and role enforcement.
- Booking state transitions.
- Payment state transitions.
- Stripe Checkout session creation.
- Stripe signature verification and webhook idempotency.
- Consistent HTTP error responses.

### 5.4 Administrative role

The project intentionally does not include a general administrator role. There is no current administrative business process that requires one. Authentication supports only `RENTER` and `OWNER`, keeping the role model focused and reducing unnecessary privilege.

---

## 6. Methodology and System Development

The project was developed with a feature-oriented full-stack approach:

1. Define the normalized data model and workflow states.
2. Establish the NestJS API, Prisma database layer and authentication.
3. Implement public listing search and protected owner operations.
4. Add renter requests and saved listings.
5. Implement server-created Stripe Checkout and webhook confirmation.
6. Build the React interface over the API contract.
7. Add seed data and local setup documentation.
8. Add unit, transition and end-to-end HTTP tests.
9. Add Vercel multi-service routing and deployment instructions.
10. Run builds and tests, fix implementation issues and document remaining account-dependent steps.

The original library-management project was used only as reference context for stack and folder choices. Mgenistay contains original application code, data design, UI, branding and business logic.

---

## 7. Technology Architecture

### 7.1 Client

The client is a React 19 single-page application built with Vite and React Router 7.

It provides:

- Responsive application routes.
- Local guest saved-list state.
- Authenticated session state.
- API error handling.
- Loading skeletons.
- Empty states.
- Search result pagination.
- Direct route support for property and profile pages.

The browser uses `VITE_API_URL` only for local development. In the Vercel setup, browser API calls use the same-origin `/api` path.

### 7.2 API

The API is a NestJS 11 application written in TypeScript. It uses:

- `class-validator` and `class-transformer` DTO validation.
- Nest guards for JWT authentication.
- Nest HTTP exceptions for consistent errors.
- Prisma for database access.
- bcryptjs for password hashes.
- Stripe SDK for Checkout and webhook verification.

### 7.3 Database

PostgreSQL is the production database. Prisma models, migrations and seed scripts make the schema reproducible. The migration is committed and the seed operation is idempotent.

### 7.4 Deployment

The root `vercel.json` defines:

- An `api` service with the NestJS entrypoint.
- A `client` service with Vite output.
- `/api/:path*` routing to the API.
- Client asset routing.
- React SPA fallback routing.

The API prefix is configurable. It is empty for local development and `api` for Vercel.

---

## 8. User Experience and Interface

The interface uses an original blue-led design with clear typography, photographic listing cards, generous spacing and simple controls.

### 8.1 Home and search

The home page includes:

- A prominent location search.
- Rent range, bedroom, availability, furnishing and pet filters.
- Popular Nairobi neighbourhood shortcuts.
- A paginated listing grid.
- Loading cards while API data is requested.
- Empty and retry states.
- Clear monthly prices and listing metadata.

### 8.2 Property details

The property page presents:

- Images.
- Location.
- Description.
- Bedrooms and bathrooms.
- Furnishing and pet information.
- Amenities.
- Availability.
- Monthly rent.
- Deposit amount.
- Owner context.
- Saved-list control.
- A viewing or rental request form.

### 8.3 Saved homes

Guest saves are maintained in browser local storage. When a guest signs in, existing saved property IDs are sent to the API and synced to the account. Failed synchronization is reported instead of being presented as success.

### 8.4 Renter requests

Renter accounts can submit request messages and proposed move-in dates. Request history includes status information and any associated payment purpose and status.

### 8.5 Owner dashboard

The owner dashboard presents:

- Listing creation and update controls.
- Publish and unpublish actions.
- Incoming request decisions.
- Payment records.
- Clear owner-only boundaries.

### 8.6 Feedback states

The application includes:

- Loading indicators.
- Loading cards.
- Empty search results.
- Profile-loading feedback.
- API error notices.
- Form validation messages.
- Disabled pagination controls.
- Request confirmation feedback.

---

## 9. Data Design

The Prisma schema is normalized and uses unique keys and indexes appropriate to the principal access patterns.

### 9.1 User

`User` stores:

- Unique email.
- bcrypt password hash.
- Display name.
- Optional phone number.
- `RENTER` or `OWNER` role.
- Creation and update timestamps.

Password hashes are stored; plain-text passwords are not.

### 9.2 Property

`Property` belongs to a single owner and stores:

- Title and description.
- Address, area and city.
- Monthly rent and deposit.
- Bedrooms and bathrooms.
- Furnished and pet-allowed indicators.
- Available-from date.
- Amenities.
- Draft, published or unpublished status.

Indexes support public status/city/area searches, rent/bedroom searches, availability and owner listing queries.

### 9.3 PropertyImage

`PropertyImage` is a separate entity with URL, alternative text and ordering. It allows a property to contain multiple images and supports ordered display.

### 9.4 SavedListing

`SavedListing` uses a composite key based on `userId` and `propertyId`. This prevents duplicate saved records and allows efficient retrieval.

### 9.5 Booking

`Booking` represents a renter request for a property. It contains a message, requested move-in date, status and timestamps. It belongs to both a renter and a property.

Booking states are:

- `REQUESTED`
- `ACCEPTED`
- `DECLINED`
- `CANCELLED`
- `PAYMENT_PENDING`
- `CONFIRMED`
- `COMPLETED`

### 9.6 Payment

`Payment` belongs to a booking and contains:

- Integer amount.
- Currency.
- Purpose.
- Payment status.
- Stripe Checkout session ID.
- Stripe payment intent ID.
- Timestamps.

Payment purposes are `DEPOSIT` or `FIRST_MONTH`.

Payment states are:

- `PENDING`
- `PAID`
- `FAILED`
- `REFUNDED`

The implementation defines `REFUNDED` as the final refund state.

### 9.7 WebhookEvent

`WebhookEvent` stores a provider event ID and event type. It provides idempotency by ensuring that a repeated Stripe event is not applied more than once.

### 9.8 Referential integrity

Property images, saved listings, bookings and payments use cascade behavior appropriate to their ownership. Deleting a property with booking history is blocked at the application layer, allowing the owner to unpublish instead and preserve historical records.

---

## 10. API Design

The API exposes public property routes, account routes, saved-list routes, renter request routes, owner routes and payment routes.

### 10.1 Authentication routes

- Register a renter.
- Sign in.
- Retrieve profile.
- Onboard as an owner.

### 10.2 Public listing routes

- Paginated property search.
- Property detail lookup.

Search supports location, rent range, bedroom count, availability date, furnished status and pet acceptance.

### 10.3 Saved-list routes

- Read saved listings.
- Save a listing.
- Remove a saved listing.

### 10.4 Renter request routes

- Create a request against a property.
- Retrieve renter request history.

### 10.5 Owner routes

- List own properties.
- Create a property.
- Update a property.
- Publish or unpublish a property.
- Remove an eligible property.
- Review own requests.
- Accept or decline a request.
- View associated payment records.

### 10.6 Payment routes

- Create Checkout for an accepted booking.
- Process signed Stripe webhooks.

The API uses paginated list responses containing `data`, `page`, `limit`, `total` and `pages`. Unknown DTO properties are rejected by validation.

---

## 11. Authentication and Authorisation

### 11.1 Password handling

Passwords are hashed with bcrypt before storage. Login uses bcrypt comparison, and account responses do not expose password hashes.

### 11.2 JWT sessions

NestJS JWT authentication issues a signed access token containing user ID, email and role. Protected routes verify the token signature and required claims.

### 11.3 Role enforcement

Owner-only operations verify the role from the signed session. The API does not accept an owner ID supplied by the browser to establish ownership.

### 11.4 Ownership enforcement

Property updates and deletes include `ownerId: sessionUser.id` in the lookup. Incoming requests and payment records are queried through properties owned by the signed-in owner. This prevents a valid owner account from managing another owner’s listings or records.

### 11.5 Consistent errors

The API uses Nest HTTP exceptions for unauthorized, forbidden, missing, conflicting and unavailable states. Validation rejects malformed or unknown fields.

---

## 12. Booking and Payment Workflows

### 12.1 Booking lifecycle

The expected high-level flow is:

1. Renter submits `REQUESTED`.
2. Owner accepts, changing the state to `ACCEPTED`.
3. Renter starts Checkout; the state becomes `PAYMENT_PENDING`.
4. Stripe reports a verified successful payment event.
5. The API changes the payment to `PAID`.
6. The API changes the booking to `CONFIRMED`.

The owner can decline or the renter/owner process can cancel according to allowed transitions.

### 12.2 Allowed transitions

Transition helpers restrict invalid state changes. For example:

- `REQUESTED` cannot confirm without acceptance and payment pending.
- `DECLINED`, `CANCELLED` and `COMPLETED` cannot move back into active states.
- `FAILED` cannot become `PAID` by an invalid direct transition.
- `PAID` can move to `REFUNDED`.

The transition rules are shared by the API implementation and tested independently.

### 12.3 Checkout

Before Checkout, the application knows the booking, payment purpose and amount. The API creates a Stripe Checkout session for the one-time deposit or first-month amount.

The browser is redirected to Stripe for collection. Mgenistay does not accept or store card numbers or CVCs.

### 12.4 Webhook verification

The payment webhook:

- Reads the raw request body.
- Retrieves the `stripe-signature` header.
- Uses the configured webhook secret.
- Reconstructs and verifies the signed event.
- Rejects missing or invalid signatures.
- Checks whether the event ID was already processed.
- Applies the payment and booking updates within a transaction.

### 12.5 Browser return is not confirmation

A successful browser redirect does not by itself confirm payment or a booking. Only a verified provider event can change payment to `PAID` and booking to `CONFIRMED`.

### 12.6 Payment limitations

Mgenistay does not claim escrow, recurring rent collection or owner payouts. Those capabilities would require additional configuration and implementation. Refund handling is represented in state logic but is not presented as a live payout or fund-holding feature.

---

## 13. Security and Data Protection

The project applies the following security controls:

- Password hashing before database storage.
- JWT verification for protected endpoints.
- Role checks for owner operations.
- Database ownership filters.
- DTO validation and rejection of unknown fields.
- Integer storage for money values to reduce currency calculation ambiguity.
- Provider-side card collection through Stripe Checkout.
- No raw card or CVC storage.
- Raw webhook body handling for signature verification.
- Provider event idempotency.
- Environment variables for database, JWT and Stripe secrets.
- No credentials in report content or source documentation.

The remaining security responsibility is deployment configuration: rotating exposed credentials, enabling database network restrictions, using strong independently generated JWT secrets and limiting Stripe keys to test mode during evaluation.

---

## 14. Testing and Quality Assurance

### 14.1 Unit tests

The API unit suite includes tests for:

- Renter rejection of owner endpoints.
- Listing update ownership scoping.
- Invalid or missing Stripe signatures.
- Verified provider event confirmation.
- Duplicate event handling.
- Booking and payment transition rules.

### 14.2 End-to-end HTTP tests

The Supertest suite starts a Nest testing application and verifies:

- Health endpoint response.
- Registration DTO validation.
- Rejection of browser-supplied `role`.
- Renter account creation from a validated request.

### 14.3 Build validation

The repository root build runs:

- Prisma Client generation.
- NestJS API compilation.
- TypeScript and Vite client compilation.

### 14.4 Direct validation commands

```powershell
npm run build
npm test --workspace @mgenistay/api
npm run test:e2e --workspace @mgenistay/api
```

The validation commands passed on 15 December 2026.

---

## 15. Deployment and Hosting

### 15.1 Vercel configuration

The repository contains one root Vercel configuration for the complete project:

- API service root: `api`
- Client service root: `client`
- API runtime: Node.js through Vercel’s `node` builder
- API entrypoint: `index.ts`
- Client framework: Vite
- Client output directory: `dist`

The API install command generates Prisma Client. The API build command compiles NestJS after Prisma generation. The function configuration includes generated Prisma runtime files in the serverless bundle.

The public routing strategy sends `/api/*` to NestJS and other application routes to the React SPA.

### 15.2 PostgreSQL

PostgreSQL must be hosted separately. Before relying on the deployed application:

1. Configure `DATABASE_URL`.
2. Deploy migrations.
3. Run the seed against the same database.
4. Verify public property responses contain seeded homes.

### 15.3 Environment configuration

Deployment requires credentials and configuration that cannot be included in source code:

- `DATABASE_URL`
- `JWT_SECRET`
- `API_GLOBAL_PREFIX`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `CLIENT_URL`
- Optional CORS configuration

The client should leave `VITE_API_URL` unset in Vercel and use same-origin `/api`.

### 15.4 Deployment status

The repository is prepared for deployment, but this report does not claim a verified live production deployment. A deployed frontend or backend must be confirmed separately with fresh endpoint responses and runtime logs. A deployment is complete only after `/api/health`, `/api/properties`, direct client routes and a test payment webhook have all been verified against the same database and configuration.

---

## 16. Validation Evidence

### 16.1 Build result

The combined production build succeeded:

- Prisma Client generation succeeded.
- NestJS API build succeeded.
- React/Vite client build succeeded.
- Vite generated `dist` assets successfully.

### 16.2 Unit test result

The API unit suite passed:

- 2 test suites passed.
- 7 tests passed.
- 0 failures.

### 16.3 HTTP test result

The Supertest suite passed:

- 1 test suite passed.
- 3 tests passed.
- 0 failures.

### 16.4 Repository and deployment evidence

The project includes:

- Genuine local UI screenshots in `docs/screenshots`.
- A Postman collection covering implemented endpoints.
- A committed Prisma migration.
- An idempotent seed.
- A root Vercel configuration.
- Deployment and setup documentation.
- API and client readme files.
- Environment templates with secret-safe placeholders.

No generated screenshot, fake result or fabricated deployment URL is included.

---

## 17. Limitations

The following limitations should be stated clearly in submission:

- The project does not include a real deployed database or Stripe account owned by the implementation.
- The project does not verify real tenancy identities or carry out background checks.
- The project does not implement property inspections or physical key exchange.
- The project does not provide escrow or hold renter funds.
- The project does not collect recurring rent or distribute payouts.
- The project does not guarantee that a listing is legally, geographically or physically accurate; verification by owners and operators is required.
- The Stripe integration is test-oriented unless real test or live credentials are independently configured.
- A live Vercel deployment must be verified after every environment and runtime change.
- Seed accounts are fictional and not intended for demonstration login.

These limitations are intentional and documented so that the platform is not misrepresented.

---

## 18. Future Enhancements

Useful future work would include:

- Image storage through a dedicated provider instead of external or seed URLs.
- Email verification and password recovery.
- Renter and owner profile verification.
- Listing moderation and optional review tools.
- Map-based neighbourhood information.
- Distance and amenity scoring.
- In-app request conversations.
- Viewing calendar integration.
- Booking expiration and cancellation policies.
- Refund and dispute workflows with provider evidence.
- Recurring rent support only when an operator explicitly provisions it.
- Audit logs for owner and payment actions.
- Monitoring, structured logging and error reporting.
- Admin tools only if an actual operational role is introduced.
- Automated browser testing across mobile and desktop layouts.
- Formal accessibility testing and localisation.

---

## 19. Results and Conclusions

Mgenistay demonstrates a complete housing-platform architecture from database to interface. It combines responsive search, saved homes, authentication, role-based listing management, booking workflows and provider-backed payment coordination.

The system’s strongest engineering outcomes are:

- Ownership is derived from the signed session rather than browser input.
- Listing deletion protects booking history.
- Booking confirmation is gated by provider payment evidence.
- Duplicate Stripe events are prevented from replaying updates.
- The API exposes consistent validation and HTTP errors.
- Public and owner data are separated by route and ownership context.
- The project includes migration, seed and deployment instructions.
- Unit and HTTP tests cover the riskiest state and authorization rules.

The project is suitable as a functioning local capstone and as a deployment-ready repository. It should not be presented as a live commercial housing service until the database, Vercel environment, payment account and webhook have been configured and verified.

---

## 20. Individual Contribution

This is an individual capstone project. The work represented by the repository includes:

- Product concept and original Mgenistay identity.
- Client interface and responsive routes.
- API design and service implementation.
- Database model and migration.
- Authentication and authorization logic.
- Property, saved-listing and booking workflows.
- Stripe Checkout and webhook integration.
- Unit and end-to-end tests.
- Seed data and setup instructions.
- Vercel deployment configuration.
- Submission documentation.

No teammate, external contributor or production service operator is claimed.

---

## 21. Repository and Submission Evidence

Key repository files:

| Evidence | Location |
|---|---|
| Project overview | `README.md` |
| API documentation | `api/README.md` |
| Client setup | `client/README.md` |
| Deployment instructions | `DEPLOYMENT.md` |
| Contribution statement | `CONTRIBUTIONS.md` |
| Prisma schema | `api/prisma/schema.prisma` |
| Migration | `api/prisma/migrations/` |
| Seed script | `api/prisma/seed.ts` |
| API application service | `api/src/app.service.ts` |
| API routes | `api/src/app.controller.ts` |
| Booking/payment transitions | `api/src/transitions.ts` |
| Unit tests | `api/src/*.spec.ts` |
| HTTP tests | `api/test/app.e2e-spec.ts` |
| Postman collection | `docs/postman_collection.json` |
| Screenshots | `docs/screenshots/` |
| Vercel configuration | `vercel.json` |

The screenshots and documentation distinguish genuine local UI evidence from the deployment status. Credentials and real personal data are not included in the report or in repository documentation.
