# Todo (USDC)

Monorepo for the **Todo** project management UI and **todo-app-core** NestJS API.

```
apps/web              Next.js 14 UI (proxies /api → Nest)
apps/todo-app-core    NestJS + Prisma + Postgres API
packages/shared       Shared enums / constants
```

![USDC logo](./apps/web/public/brand/usdc-logo-light.png)

## Default: Nest + Postgres

```bash
docker compose up -d          # local Postgres fallback on host port 55432
npm install --legacy-peer-deps
npm run db:generate
npm run db:migrate --workspace=apps/todo-app-core -- --name init
npm run db:seed
npm run dev:api
npm run dev:web
```

`apps/web/.env.local`:

```env
DEMO_MODE=false
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEST_API_URL=http://localhost:4000
```

Seed login: `demo@local.dev` / `demo1234`

### Database: Neon (preferred) or local Docker

**Neon**

1. Sign in at [console.neon.tech](https://console.neon.tech).
2. **New Project** → name (e.g. `todo-app`) → pick a region → Create.
3. Open the project → **Connect** in the console nav.
4. Choose branch / database / role. Leave **Connection pooling** on for the pooled URI (hostname contains `-pooler`).
5. Copy the connection string into `apps/todo-app-core/.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@ep-....neon.tech/neondb?sslmode=require"
```

6. From repo root:

```bash
npm run db:generate
npm run db:migrate --workspace=apps/todo-app-core -- --name init
npm run db:seed
npm run dev:api
```

**Local Docker fallback** (no Neon yet):

```env
DATABASE_URL="postgresql://todo:todo@127.0.0.1:55432/todo?schema=public"
```

```bash
docker compose up -d
```

### Google OAuth checklist (Nest)

Do **not** invent Client ID/Secret — create them in Google Cloud, then paste into `apps/todo-app-core/.env`.

1. [Google Cloud Console](https://console.cloud.google.com/) → create/select a project.
2. **APIs & Services → OAuth consent screen** → External (or Internal) → app name → save. Add your Google account as a test user if status is Testing.
3. **Credentials → Create credentials → OAuth client ID → Web application**.
4. Authorized JavaScript origins: `http://localhost:3000`
5. Authorized redirect URIs (must match env exactly):

```text
http://localhost:3000/api/auth/google/callback
```

6. Copy Client ID + Client Secret into `apps/todo-app-core/.env`:

```env
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_CALLBACK_URL=http://localhost:3000/api/auth/google/callback
OAUTH_SUCCESS_REDIRECT=http://localhost:3000
OAUTH_FAILURE_REDIRECT=http://localhost:3000/sign-in?oauth=failed
WEB_ORIGIN=http://localhost:3000
```

7. Restart `npm run dev:api` (and web). Sign-in → **Login with Google** hits Nest via the Next `/api` proxy.

Until those vars are set, `/api/auth/google` returns 503 with a clear message.

## Optional in-memory demo

`DEMO_MODE=true` / `NEXT_PUBLIC_DEMO_MODE=true` — web only, no Nest/Postgres.
