# Kizuna – Internship Application Management System

Kizuna is an internship application management system with a React client and Node.js REST API. Students browse roles and apply; administrators manage opportunities and review applications. The API uses SQLite locally and Turso (libSQL) for shared production storage, with JWT authentication, bcrypt, and Zod request validation.

## Technology

React, Vite, Node.js ES modules, Express, Prisma with SQLite, bcrypt, JSON Web Tokens, Zod, Helmet, and Morgan.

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
├── data/kizuna.db               # Local SQLite database and one-time import source
├── middlewares/                 # Authentication, roles, validation, errors
├── models/                      # Parameterized SQLite queries
├── routes/                      # API route definitions
├── scripts/createAdmin.js
├── scripts/importSqliteToTurso.js # Explicit, repeatable SQLite-to-Turso import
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

The local server uses `backend/data/kizuna.db`. Copy `.env.example` to `.env` and set a `JWT_SECRET` of at least 32 characters. Turso variables are only required when the backend runs with `NODE_ENV=production` or on Vercel.

```sh
cp .env.example .env
npm start
```

Start the server directly with environment variables if you do not want a `.env` file:

```sh
JWT_SECRET='replace-with-a-long-random-secret' npm start
```

The development watcher is available with `npm run dev`. The API initializes the SQLite file at `backend/data/kizuna.db`. Its `CREATE TABLE IF NOT EXISTS` schema is safe to apply repeatedly and does not reset existing records.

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

## Deploy frontend and API on Vercel with Turso

The existing Vercel Multi-Service project keeps the frontend at `/` and the backend API at `/api/*`. In production the API uses Prisma 7's `@prisma/adapter-libsql` to connect directly to the shared Turso database. Local development continues to use `@prisma/adapter-better-sqlite3` and SQLite.

Set these variables for the backend service in Vercel:

- `TURSO_DATABASE_URL`
- `TURSO_AUTH_TOKEN`
- `JWT_SECRET` (keep the existing value so current JWTs remain valid)

Provision the Turso database, then from `backend/` set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in the shell and run the one-time import:

```sh
npm run db:import-turso
```

The command imports rows from `data/kizuna.db`, preserves IDs and relationships, refuses conflicting existing rows without overwriting them, and can be rerun safely. It does not create demo records. The application also ensures the existing schema/indexes on startup using idempotent `CREATE ... IF NOT EXISTS` statements. Check `/api/health` after configuring the backend; a healthy response includes `"database":"connected"`. The frontend continues to call the same-origin `/api` path.

## API endpoints

Success responses have `{ "success": true, "message": "...", "data": {} }`. Errors have `{ "success": false, "message": "..." }`. Include `Authorization: Bearer <token>` for protected routes.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Check API and database connectivity |
| POST | `/api/auth/register` | Public | Register a student |
| POST | `/api/auth/login` | Public | Log in; receive a JWT |
| GET | `/api/auth/me` | Authenticated | Current safe user profile |
| PATCH | `/api/auth/me` | Authenticated | Update the current user's name |
| PATCH | `/api/users/me` | Authenticated | Update the current user's name |
| DELETE | `/api/users/me` | Authenticated | Delete the current user's account and applications |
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
