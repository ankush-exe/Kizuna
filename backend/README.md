# Kizuna – Internship Application Management System

Kizuna is a Node.js REST API for managing internship listings and applications. This repository currently contains Milestone 1: the Express server, SQLite/Prisma connection, and database-aware health endpoint.

## Requirements

- Node.js 20.19 or newer
- npm

## Setup

From this directory, install dependencies and copy `.env.example` to `.env`:

```sh
npm install
cp .env.example .env
npm run db:generate
```

The SQLite database is fixed at `data/kizuna.db`. Its path is resolved from the backend directory and cannot be redirected through an environment variable. Do not point this project at another application's database.

## Run

```sh
npm run dev
```

The API listens on the configured `PORT` (default `5000`). Check database availability with:

```sh
curl -i http://localhost:5000/api/health
```

When SQLite is reachable, the endpoint returns HTTP 200:

```json
{
  "success": true,
  "message": "Kizuna API is healthy",
  "database": "connected"
}
```

It returns HTTP 503 if Prisma cannot query the SQLite database.

## Database configuration

The SQLite provider is declared in `prisma/schema.prisma`. Prisma 7 reads the connection URL from `prisma.config.ts`; both CLI migrations and the Express runtime use the same fixed path under `data/kizuna.db`. The legacy JavaScript client generator is used so this ES module backend can run without a TypeScript compilation step.

Create/apply schema migrations with:

```sh
npm run db:migrate -- --name init
```

`JWT_SECRET` and `JWT_EXPIRES_IN` are reserved for later authentication work.
