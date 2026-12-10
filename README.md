# Kizuna – Internship Application Management System

Kizuna is an internship application management system with a React client and Node.js REST API. Students browse roles and apply; administrators manage opportunities and review applications. The API uses a bundled SQLite database through libSQL, JWT authentication, bcrypt, and Zod request validation.

## Technology

React, Vite, Node.js ES modules, Express, SQLite/libSQL (`@libsql/client`), bcrypt, JSON Web Tokens, Zod, Helmet, and Morgan.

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
├── data/kizuna.db               # Bundled SQLite seed database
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

The development watcher is available with `npm run dev`. The API initializes the SQLite file at `backend/data/kizuna.db`. On Vercel, it copies the bundled database to the writable `/tmp` directory before opening it. The schema uses `CREATE TABLE IF NOT EXISTS` and does not reset existing records.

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

Vercel functions do not provide durable local file storage. The deployment bundles `backend/data/kizuna.db` as its initial data, then copies it to `/tmp` so SQLite can read and write while that function instance is running. Writes made at runtime are temporary and can be lost on a cold start or served by another instance. This setup is intended for the college demonstration; it is not suitable for durable multi-instance production data.

The root `vercel.json` defines a single Vercel project with two services. From the repository root, link the repo to the existing Vercel project and deploy both services together:

1. Run `vercel link` from the repository root to connect the single multi-service project.
2. Ensure `JWT_SECRET` is set for the backend in Vercel (at least 32 characters). The same `process.env.JWT_SECRET` value is used for token signing and verification. No database URL or database credentials are required. The frontend and API share one origin, so the browser uses the same-origin `/api` route without CORS configuration.
3. Run `vercel dev` from the repository root to test both services together, then deploy the commit under the existing project.

The top-level rewrites make the frontend public at `/` and route `/api/...` requests to the backend. The SQL schema and seed database are included in the backend function bundle. Check `https://<deployment-domain>/api/health`; a healthy response includes `"database":"connected"`.

Do not provision or modify accounts in a live Vercel function: its `/tmp` database is temporary. For demo accounts and listings, update the bundled database before deployment. Never commit `.env` or credentials.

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
