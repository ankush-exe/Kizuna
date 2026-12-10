# Kizuna Vercel Deployment Configuration

Kizuna uses one Vercel project with two services defined in the repository-root `vercel.json`:

- `frontend` builds the Vite app from `frontend/` and is routed at `/`.
- `backend` runs the Express app from `backend/` and is routed at `/api` and `/api/*`.

Vercel service rewrites preserve the original request path. Express mounts its routers at `/api/auth`, `/api/internships`, and `/api/applications`, so no path stripping or extra `/api` prefix is needed. The frontend uses same-origin `/api/...` calls in production. No service binding is needed because the browser calls the public route; there are no server-side calls between the frontend and backend services.

## Environment variables

Configure production variables in the Vercel project's **Settings → Environment Variables**. The Turso integration can provide the two database variables. Do not put secrets in `VITE_*` variables; Vite embeds those values in browser assets.

| Variable | Service / use | Required | Secret | Configuration |
| --- | --- | --- | --- | --- |
| `TURSO_DATABASE_URL` | Backend database endpoint | Yes in Vercel | No, but keep it server-side | Add the Turso Marketplace integration to the Vercel project and use its provided value. |
| `TURSO_AUTH_TOKEN` | Backend database authentication | Yes in Vercel | Yes | Use the Turso integration's provided value. Never commit or expose it to Vite. |
| `JWT_SECRET` | Backend JWT signing and verification | Yes | Yes | Set a cryptographically random value at least 32 characters long in Vercel. Use a different value for Preview and Production if configured separately. |
| `JWT_EXPIRES_IN` | Backend token lifetime | No; defaults to `1d` | No | Optionally set a `jsonwebtoken` duration such as `1d`. |
| `NODE_ENV` | Backend logging and production database guard | Yes for deployment | No | Set to `production` for the Vercel deployment. |
| `PORT` | Local Express listener | No in Vercel | No | Vercel serves the exported Express app as a function; do not set this for Vercel. Locally it defaults to `5001`. |
| `BACKEND_URL` | Vite development proxy target | No; defaults to `http://127.0.0.1:5001` | No | Local development only. Do not configure it in Vercel. |
| `VITE_API_BASE` | Optional Vite development API override | No; production is fixed to `/api` | No | Local development only. Production requests always use `/api`; do not set this in Vercel. |
| `ADMIN_NAME` | One-time admin provisioning script | No for serving requests | No | Supply only when running `npm run admin:create`; do not add as an application runtime variable. |
| `ADMIN_EMAIL` | One-time admin provisioning script | No for serving requests | Personal data | Supply only when running `npm run admin:create`; do not add as an application runtime variable. |
| `ADMIN_PASSWORD` | One-time admin provisioning script | No for serving requests | Yes | Supply securely only when running `npm run admin:create`; never commit it. |

`backend/.env.example` contains placeholders for local development. The actual `backend/.env` and local `backend/data/kizuna.db` are ignored by Git. Local records are not copied to Turso automatically.

## Runtime and security notes

- `backend/server.js` exports the Express app for Vercel and calls `app.listen()` only when run directly for local development.
- The backend uses the module-scoped `@libsql/client`; the same client supports the local SQLite file and remote Turso. The local client is closed during local process shutdown. Vercel-managed function lifecycle is left to the platform.
- Vercel rewrites keep `/api` in the path, matching the Express mounts. The root rewrite sends all other paths to the Vite service for its SPA fallback.
- The app uses bearer JWTs in the `Authorization` header and browser local storage; it does not use cookies or server sessions, so cookie security and CSRF settings do not apply. Helmet remains enabled.
- The services share one origin, so production CORS middleware is unnecessary. Vite's development proxy handles local `/api` requests.
- The application has no file uploads, WebSockets, backend background jobs, or long-running worker loops. The React client polls the health route while open; it is not a backend job.
- No application-level rate limiter is configured. Vercel Firewall/rate controls can be configured for the public API if the deployment requires request throttling; do not rely on per-instance memory limits for distributed protection.

## CLI commands

Run these from the repository root after linking the Vercel project and configuring its environment variables:

```sh
vercel dev
vercel --prod
```

The first command runs both services together. Check `/api/health` on the resulting local or deployed domain to verify API and database connectivity.
