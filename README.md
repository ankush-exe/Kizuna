# Kizuna – Internship Application Management System

Kizuna is an internship application management system with a React client and Node.js REST API. Students browse roles and apply; administrators manage opportunities and review applications. The API uses SQLite through libSQL, JWT authentication, bcrypt, and Zod request validation. Local development uses `backend/data/kizuna.db`; Vercel deployments use hosted Turso SQLite.

## Technology

React, Vite, Node.js ES modules, Express, SQLite/libSQL (`@libsql/client`), Turso, bcrypt, JSON Web Tokens, Zod, Helmet, and Morgan.

## Project structure

```text
frontend/                         # React + Vite client
├── src/App.jsx
├── src/api.js
└── vite.config.js
backend/
├── config/db.js
├── controllers/                 # Authentication, internships, applications
├── database/schema.sql          # Idempotent schema; never resets existing data
├── data/kizuna.db               # Local SQLite file (gitignored; not used in Vercel production)
├── middlewares/                 # Authentication, roles, validation, errors
├── models/                      # Parameterized SQLite queries
├── routes/                      # API route definitions
├── scripts/createAdmin.js
├── server.js                    # Express entry point and route mounting
├── utils/
├── validators/
└── package.json
```

## Installation and startup

Use Node.js 20.19 or newer. From `backend/`:

```sh
npm install
```

The server starts without a `.env` file. Copy `.env.example` to `.env` to configure JWT settings, or set `JWT_SECRET` in the shell. Authentication token issuance requires a secret of at least 32 characters.

```sh
cp .env.example .env
npm start
```

Start the server directly with environment variables if you do not want a `.env` file:

```sh
JWT_SECRET='replace-with-a-long-random-secret' npm start
```

The development watcher is available with `npm run dev`. Without Turso variables, the API initializes the local SQLite file at `backend/data/kizuna.db`. The path is based on the backend directory and cannot be redirected. In production, configure `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`; the API refuses to use a local file. The schema uses `CREATE TABLE IF NOT EXISTS` and does not reset data.

Verify startup and database connectivity:

```sh
curl -i http://localhost:5001/api/health
```

## Provision an administrator

Public registration always creates students. Set credentials in the current shell and run the script. The password prompt below is silent:

```sh
read -r -p 'Admin name: ' ADMIN_NAME
read -r -p 'Admin email: ' ADMIN_EMAIL
read -r -s -p 'Admin password (12+ characters): ' ADMIN_PASSWORD
printf '\n'
export ADMIN_NAME ADMIN_EMAIL ADMIN_PASSWORD
npm run admin:create
unset ADMIN_NAME ADMIN_EMAIL ADMIN_PASSWORD
```

The script hashes the password and refuses to replace an existing account or promote an existing student.

## Deploy frontend, API, and SQLite on Vercel

Vercel functions do not provide durable local file storage. Kizuna keeps SQLite by using Turso Cloud (libSQL, SQLite-compatible) through Vercel's Turso Marketplace integration. The local `backend/data/kizuna.db` remains gitignored; committing it would not make writes persistent on Vercel.

Create two Vercel projects from this same GitHub repository so Vercel builds the frontend and API from their own folders:

1. Create the API project with **Root Directory** set to `backend/`. Vercel detects the Express app in `server.js`; `backend/vercel.json` includes the SQL schema in the function bundle.
2. Add the **Turso** integration to the API project from Vercel Marketplace. It provides `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
3. Add `JWT_SECRET` (at least 32 random characters), `JWT_EXPIRES_IN=1d`, `NODE_ENV=production`, and `CORS_ORIGINS` set to the exact frontend origin (for example `https://kizuna.vercel.app`) to the API project. Redeploy it after adding variables.
4. Create the frontend project from the same repository with **Root Directory** set to `frontend/`. Set `VITE_API_BASE` to the API deployment URL plus `/api` (for example `https://kizuna-api.vercel.app/api`), then deploy.
5. Add any additional frontend production or preview origins to the API's `CORS_ORIGINS` value, separated by commas.

The two Vercel projects deploy independently from the same repo. Once linked, a push can trigger both deployments. Check `https://<api-deployment>/api/health`; a healthy response includes `"database":"connected"`.

To provision an admin in production, pull the API project's production environment variables into `backend/.env`, add `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` to that ignored file, then run `npm run admin:create` from `backend/`. The script connects to Turso when its URL and token are set. Do not commit `.env` or the local database.

Existing local user, internship, and application records are not automatically copied to Turso. Create or import demo records there separately after the production database is connected.

## API endpoints

Success responses have `{ "success": true, "message": "...", "data": {} }`. Errors have `{ "success": false, "message": "..." }`. Include `Authorization: Bearer <token>` for protected routes.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Check API and SQLite connectivity |
| POST | `/api/auth/register` | Public | Register a student |
| POST | `/api/auth/login` | Public | Log in; receive a JWT |
| GET | `/api/auth/me` | Authenticated | Current safe user profile |
| GET | `/api/internships` | Public | Active internships; supports `q`, `page`, `limit` |
| GET | `/api/internships/:id` | Public/Admin | Active details; admins can also read inactive listings |
| POST | `/api/internships` | Admin | Create an internship |
| PUT | `/api/internships/:id` | Admin | Replace/update an internship |
| DELETE | `/api/internships/:id` | Admin | Delete only when no applications exist |
| POST | `/api/applications` | Student | Apply to an active, non-expired internship |
| GET | `/api/applications/my` | Student | List the current student's applications |
| GET | `/api/applications` | Admin | List all applications |
| PATCH | `/api/applications/:id/status` | Admin | Set pending, reviewing, shortlisted, or rejected |

List endpoints accept `page` and `limit` (maximum 100). Internship search checks title and company. Invalid request data returns 422, missing/invalid authentication returns 401, forbidden roles return 403, missing records return 404, and duplicate/conflicting records return 409.

## Testing with Thunder Client

Create requests manually in Thunder Client with base URL `http://localhost:5001`. Start with student registration and login, then create an admin with the command above and log in as that admin. Copy each login token into the `Authorization: Bearer <token>` header for protected requests. Create an internship before applying, and reuse its returned numeric ID for application tests. Try duplicate registration/application, invalid IDs, missing tokens, and student attempts to call admin endpoints to verify the error and authorization responses.

## React frontend

The React application lives in `frontend/`. Start the backend first on port `5001`, then in another terminal:

```sh
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to `http://127.0.0.1:5001`; set `BACKEND_URL` when the backend uses another address. Students can register, browse roles, apply, and track application status. Admins sign in with an account provisioned by `npm run admin:create` and can manage listings and review applications.
