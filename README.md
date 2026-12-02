# Todo

Monorepo: Next.js UI + NestJS API + shared package.

```
apps/web              Next.js 14 (proxies /api → Nest when demo is off)
apps/todo-app-core    NestJS + Prisma + Postgres
packages/shared       Shared enums / constants
```

## Quick start

1. Copy env templates and fill values locally (do not commit real secrets):

```bash
cp apps/web/.env.example apps/web/.env.local
cp apps/todo-app-core/.env.example apps/todo-app-core/.env
```

2. Install and run:

```bash
npm install --legacy-peer-deps
npm run db:generate
npm run db:migrate --workspace=apps/todo-app-core
npm run db:seed
npm run dev:api
npm run dev:web
```

Open http://localhost:3000 — seed user is documented in `apps/todo-app-core` seed output / local notes (not published here).

## Configuration

All environment keys live in:

- `apps/web/.env.example`
- `apps/todo-app-core/.env.example`

Use those files as the source of truth. README stays free of connection strings and OAuth secrets.

**Database:** Neon (pooled `DATABASE_URL`) or local Docker Postgres (`docker compose up -d`, see core `.env.example`).

**Optional Neon CLI:** `neon login` → `neon env pull` → `npm run neon:wire` to copy URLs into `apps/todo-app-core/.env`.

**Google OAuth:** create a Web client in Google Cloud, then set the keys listed in `apps/todo-app-core/.env.example`. Callback must match `GOOGLE_CALLBACK_URL`.

## Demo mode

Set `DEMO_MODE=true` and `NEXT_PUBLIC_DEMO_MODE=true` in `apps/web/.env.local` for an in-memory UI-only run (no Nest/Postgres).

## Local SSO (Keycloak)

```bash
npm run keycloak:up
```

See `infra/keycloak/README.md`. Todo sign-in → **Login with SSO** uses OIDC (`/api/auth/oidc`).

Please contact the owner to be provided with the env file for the project :3
