# Todo (USDC)

Monorepo for the **Todo** project management UI and **todo-app-core** NestJS API.

```
apps/web              Next.js 14 UI (demo mode + Nest proxy)
apps/todo-app-core    NestJS + Prisma + Postgres API
packages/shared       Shared enums / constants
```

![USDC logo](./apps/web/public/brand/usdc-logo-light.png)

## Demo mode (default — in-memory, no API DB)

```bash
# from repo root
npm install --legacy-peer-deps
npm run dev:web
```

http://localhost:3000/sign-in — `demo@local.dev` / `demo1234`

`apps/web/.env.local`:

```env
DEMO_MODE=true
NEXT_PUBLIC_DEMO_MODE=true
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Real API (Nest + Postgres)

1. Start Postgres (Docker):

```bash
docker compose up -d
```

2. Configure API (`apps/todo-app-core/.env` is prefilled for local Docker on host port **55432**).

3. Migrate + seed + run API:

```bash
npm install --legacy-peer-deps
npm run db:generate
npm run db:migrate --workspace=apps/todo-app-core -- --name init
npm run db:seed
npm run dev:api
```

4. Point the web app at Nest (same origin via proxy):

```env
# apps/web/.env.local
DEMO_MODE=false
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEST_API_URL=http://localhost:4000
```

5. Run web: `npm run dev:web`

Login still uses `demo@local.dev` / `demo1234` after seed.
