# ProffsKontakt CRM Starter (Netlify + Neon Postgres)

This is a **minimal starter** that implements the core structure for:
- Netlify Functions (Node.js) API
- Neon Postgres schema & migrations
- Simple static frontend to **preview** the three roles (mocked auth headers)

> This is *not* production-ready security, but a working scaffold to iterate on.

## Prereqs
- Node 18+
- Netlify CLI: `npm i -g netlify-cli`
- Neon Postgres database (or any Postgres 14+)
- `npm install`

## Environment Variables
Create a `.env` file (Netlify picks these up locally and in dashboard) with:
```
DATABASE_URL=postgres://USER:PASSWORD@HOST:PORT/DB?sslmode=require
TIMEZONE=Europe/Stockholm
BASE_COMMISSION_CENTS=10000
PER_COMPANY_COMMISSION_CENTS=10000
DEFAULT_CREDIT_DAYS=14
# For webhook verification if you add it later
ADVERSUS_WEBHOOK_SECRET=change-me
```

## Initialize DB
```
psql "$DATABASE_URL" -f migrations/001_init.sql
```

## Run locally
```
npm install
netlify dev
```
- Frontend: http://localhost:8888
- API: http://localhost:8888/.netlify/functions/*

## Deploy
1. Push repo to GitHub
2. Connect to Netlify → set environment variables in Site settings
3. Neon connection string in `DATABASE_URL`
4. Deploy; run migration once (via CI step or manual `psql`)

## Mocked auth (for preview)
Use the role switcher in the top-right of the UI. It sets request headers:
```
x-mock-role: admin | company | seller
x-mock-user: <email>
x-mock-company-id: <uuid-if-role=company>
```
In production, replace with your real auth (Clerk/Auth0) and resolve `req.user` accordingly in `src/utils/auth.js`.
