# Deployment

Mgenistay is **not deployed**. This repository contains configuration and code only; it does not include Vercel account access, a hosted database, payment credentials, or a live URL.

## Vercel project

The root [`vercel.json`](vercel.json) uses Vercel’s current `services` configuration: one `api` service and one `client` service in a single project. The project root has the `Other` framework preset because it is a multi-service configuration; the client service itself uses Vite. Service build, install, and output settings are kept in those service definitions. The root rewrites route `/api/*` to the NestJS service, `/assets/*` to built client assets, and other paths to the client’s `index.html` for React Router navigation. There are no browser-side service bindings; the browser calls the same-origin `/api` path.

Use **one Vercel project** for both services. If the client is already deployed, update that existing Vercel project; do not create a second project for the API.

1. In the existing project's **Settings → Build and Deployment → Root Directory**, set the root to the repository root (`./`). This setting is the project configuration root; it must not be `client` or `api`. The service roots are already set separately in the root `vercel.json`.
2. Set the root **Framework Preset** to **Other** if Vercel auto-detects Vite and shows a configuration mismatch. Do not set the root directory to `client`; the root `vercel.json` declares both services and routes between them. The client service is configured to use Vite.
3. Clear any project-level **Build Command** and **Output Directory** overrides so Vercel uses the service-specific settings in the committed root `vercel.json`. The API service install command runs `npm install && npx prisma generate`; its build runs `npm run build`, which explicitly generates Prisma Client before compiling NestJS. The client service installs, builds with Vite, and publishes `dist`.
4. In the Vercel project settings, select Node.js 24.x for the project runtime. In `vercel.json`, the API service's `"runtime": "node"` selects Vercel's Node backend builder; it is not the Node.js version selector. Confirm that the project uses the committed root `vercel.json`.
5. Configure the API service environment variables below for **Preview** and **Production** as appropriate. Do not copy secret values into this repository.
6. Configure the Stripe webhook endpoint to the deployed same-origin path `/api/payments/webhook`; subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, and `charge.refunded`.
7. Deploy only after the external PostgreSQL database has been migrated and seeded.

The API service uses `API_GLOBAL_PREFIX=api` in Vercel so its Nest routes match the `/api/*` public rewrite. Locally, leave the prefix empty.

### API service environment

Required:

- `DATABASE_URL` — PostgreSQL connection string from your database host.
- `JWT_SECRET` — independently generated random secret, at least 32 characters.
- `API_GLOBAL_PREFIX=api` — Vercel only; local development keeps this empty.
- `STRIPE_SECRET_KEY` — Stripe **test-mode** secret key to enable Checkout.
- `STRIPE_WEBHOOK_SECRET` — signing secret for the exact deployed webhook endpoint.
- `CLIENT_URL` — actual deployed client origin used for Checkout return URLs.

Also configure `JWT_EXPIRES_IN_SECONDS` (default `86400`) and `CORS_ORIGINS` if making cross-origin requests. With the same-origin rewrites, the browser does not need a separate API URL. Use `api/.env.vercel.example` as a variable-name guide only; its values are placeholders.

### Client service environment

For local development, copy `client/.env.example` to `client/.env`; it points to `http://localhost:3001`. In Vercel, leave `VITE_API_URL` unset so the built browser app uses same-origin `/api`. Never set a production browser URL to `localhost`.

## PostgreSQL

Create a PostgreSQL database with SSL/TLS enabled for hosted environments. Set the API service’s `DATABASE_URL`, then run migrations and the idempotent seed from a trusted local machine or CI runner with that database URL:

```powershell
npm ci
npm run prisma:migrate --workspace @mgenistay/api
npm run prisma:seed --workspace @mgenistay/api
```

The database **must be migrated and seeded before relying on the deployed application**. The seed contains fictional sample listings in Kilimani, Westlands, Kileleshwa, Lavington, Parklands, and Karen. Seeded owner accounts use `example.test` addresses and randomly generated, unknown passwords.

## Payments

Payments are disabled unless both Stripe keys are provided. Without credentials, checkout returns an explicit service-unavailable error; Mgenistay never simulates or reports a fake payment as successful.

1. Create a Stripe account and use test-mode credentials only during evaluation.
2. Configure `STRIPE_SECRET_KEY` on the API service.
3. Register `/api/payments/webhook` in Stripe and copy that endpoint’s signing secret into `STRIPE_WEBHOOK_SECRET`.
4. Confirm the frontend displays the chosen purpose and amount before redirecting to Stripe Checkout.
5. Verify the webhook signature and event delivery in Stripe’s test dashboard. A browser return from Checkout alone does not confirm a booking.

Mgenistay does not implement escrow, recurring rent collection, or owner payouts. No card number or CVC is accepted or stored by the application.

## Verify after deployment

- Open `/` and `/homes/<a-seeded-property-id>` directly; Vercel should return the React app for both client paths.
- Open `/api/health`; the response should be JSON with `status: "ok"`.
- Check `/api/properties` for seeded homes and pagination metadata.
- Test invalid API input and unauthenticated owner requests return HTTP errors.
- In Stripe test mode, accept a renter request, start Checkout, then verify the signed webhook marks payment `PAID` and booking `CONFIRMED`.
- Do not describe the app as deployed or payments as live until those checks pass on the actual Vercel project.

## Troubleshooting

- **API routes return 404:** confirm `API_GLOBAL_PREFIX=api`, the `api` service entrypoint, and that root rewrites are unchanged.
- **Vercel reports `INVALID_RUNTIME`:** the API service must use `"runtime": "node"`; the Node.js version (24.x) is selected separately in project settings.
- **Vercel reports `STATIC_BUILD_NO_OUT_DIR` for `public`:** the deployment is not using the repository-root multi-service configuration. In the existing Vercel project, set **Root Directory** to `./`, choose **Other**, clear root build/output overrides, and redeploy. Do not set the project root to `api`; that makes Vercel build the Nest package as a standalone static project instead of building both configured services.
- **Database connection fails:** verify `DATABASE_URL`, network access, TLS settings, and that migrations completed.
- **Prisma Client missing:** rerun the API install command `npm install && npx prisma generate`; inspect the API service build log.
- **Runtime reports `Cannot find module '@prisma/client'`:** confirm the API workspace build runs `prisma generate` before `nest build` and that the API service install/build commands from the root `vercel.json` are in use. The API function explicitly includes Prisma Client and its generated runtime files in the serverless bundle.
- **No homes appear:** run the migration and seed against the same database used by the API.
- **Checkout unavailable:** provide Stripe test keys. This is an explicit disabled state, not a local fake-payment success.
- **Webhook signature fails:** use the endpoint-specific `whsec_...` secret and ensure the request reaches the API with its raw body intact.
- **Client route fails on refresh:** keep the final `/index.html` service rewrite so React Router can resolve direct paths.
