# Mgenistay client

React, React Router, Vite, TypeScript, and responsive CSS. The renter-facing experience includes location search, filters, home details, guest and account saved lists, authentication, renter profile, requests, and provider checkout. The owner experience includes onboarding, listing CRUD/publishing, request decisions, and payment records.

## Local development

From the repository root:

```powershell
Copy-Item client\.env.example client\.env
npm run dev:api
npm run dev
```

The API must be running with a migrated and seeded PostgreSQL database. The example uses `http://127.0.0.1:3001`; production leaves `VITE_API_URL` unset so browser requests use same-origin `/api`. Vite also proxies `/api` to the local API when `VITE_API_URL` is unset.

Guest saved homes persist in local storage. Once a user signs in, saved IDs are synced to the authenticated saved-list API. The client does not collect card data; a renter is redirected to the Stripe-hosted Checkout page after the server creates a session.

## Build

```powershell
npm run build --workspace @mgenistay/client
```
