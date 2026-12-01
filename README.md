# Todo (USDC)

Monorepo for the **Todo** project management UI and **todo-app-core** NestJS API.

```
apps/web              Next.js 14 UI (proxies /api → Nest)
apps/todo-app-core    NestJS + Prisma + Postgres API
packages/shared       Shared enums / constants
```

![USDC logo](./apps/web/public/brand/usdc-logo-light.png)

## Default: real mode (Nest + Postgres)

```bash
# from repo root
docker compose up -d
npm install --legacy-peer-deps
npm run db:generate
npm run db:migrate --workspace=apps/todo-app-core -- --name init
npm run db:seed
npm run dev:api    # http://localhost:4000
npm run dev:web    # http://localhost:3000
```

`apps/web/.env.local` (default):

```env
DEMO_MODE=false
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEST_API_URL=http://localhost:4000
```

Postgres (Docker) listens on host port **55432**. API `.env` is prefilled in `apps/todo-app-core/.env.example`.

Sign-in after seed: `demo@local.dev` / `demo1234`

## Optional: in-memory demo (no API DB)

Set `DEMO_MODE=true` and `NEXT_PUBLIC_DEMO_MODE=true` in `apps/web/.env.local`, then only `npm run dev:web`. Data is not persisted.
