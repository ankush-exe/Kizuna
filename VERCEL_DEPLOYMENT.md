# Kizuna Vercel Deployment Configuration

Kizuna uses one Vercel project with two services defined in the repository-root `vercel.json`:

- `frontend` builds the Vite app from `frontend/` and is routed at `/`.
- `backend` runs the Express app from `backend/` and is routed at `/api` and `/api/*`.

Vercel service rewrites preserve the original request path. Express mounts its routers at `/api/auth`, `/api/internships`, and `/api/applications`, so no path stripping or extra `/api` prefix is needed. The frontend uses same-origin `/api/...` calls in production. No service binding is needed because the browser calls the public route; there are no server-side calls between the frontend and backend services.

## Environment variables

Configure `JWT_SECRET` in the Vercel project's **Settings → Environment Variables**. Do not put secrets in `VITE_*` variables; Vite embeds those values in browser assets.

| Variable | Service / use | Required | Secret | Configuration |
| --- | --- | --- | --- | --- |
| `JWT_SECRET` | Backend JWT signing and verification | Yes | Yes | Set a cryptographically random value at least 32 characters long in Vercel. Use a different value for Preview and Production if configured separately. |
| `JWT_EXPIRES_IN` | Backend token lifetime | No; defaults to `1d` | No | Optionally set a `jsonwebtoken` duration such as `1d`. |
| `NODE_ENV` | Backend request logging | No | No | Vercel sets this for production deployments; it does not select the database. |
| `PORT` | Local Express listener | No in Vercel | No | Vercel serves the exported Express app as a function; do not set this for Vercel. Locally it defaults to `5001`. |
| `BACKEND_URL` | Vite development proxy target | No; defaults to `http://127.0.0.1:5001` | No | Local development only. Do not configure it in Vercel. |
| `VITE_API_BASE` | Optional Vite development API override | No; production is fixed to `/api` | No | Local development only. Production requests always use `/api`; do not set this in Vercel. |
| `ADMIN_NAME` | One-time admin provisioning script | No for serving requests | No | Supply only when running `npm run admin:create`; do not add as an application runtime variable. |
| `ADMIN_EMAIL` | One-time admin provisioning script | No for serving requests | Personal data | Supply only when running `npm run admin:create`; do not add as an application runtime variable. |
| `ADMIN_PASSWORD` | One-time admin provisioning script | No for serving requests | Yes | Supply securely only when running `npm run admin:create`; never commit it. |

`backend/.env.example` contains placeholders for local development. `backend/.env` remains ignored by Git. The bundled SQLite file includes the demonstration records.

## Runtime and security notes

- `backend/server.js` exports the Express app for Vercel and calls `app.listen()` only when run directly for local development.
- The backend uses Prisma's `better-sqlite3` adapter with a local SQLite file. Vercel bundles the seed database and copies it to writable `/tmp` before opening it. Vercel's function filesystem is temporary: runtime database writes are not durable across cold starts or instances. Prisma is disconnected during local process shutdown; Vercel manages the function lifecycle.
- Vercel rewrites keep `/api` in the path, matching the Express mounts. The root rewrite sends all other paths to the Vite service for its SPA fallback.
- The app uses bearer JWTs in the `Authorization` header and browser local storage; it does not use cookies or server sessions, so cookie security and CSRF settings do not apply. Helmet remains enabled.
- The services share one origin, so production CORS middleware is unnecessary. Vite's development proxy handles local `/api` requests.
- The application has no file uploads, WebSockets, backend background jobs, or long-running worker loops. The React client polls the health route while open; it is not a backend job.
- No application-level rate limiter is configured. Vercel Firewall/rate controls can be configured for the public API if the deployment requires request throttling; do not rely on per-instance memory limits for distributed protection.

## CLI commands

Run these from the repository root after linking the Vercel project and setting `JWT_SECRET`:

```sh
vercel dev
vercel --prod
```

The first command runs both services together. Check `/api/health` on the resulting local or deployed domain to verify API and database connectivity.
