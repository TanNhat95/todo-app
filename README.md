# Todo

**USDC** project management — workspaces, tasks, table / kanban / calendar. Built with Next.js 14, Hono, Appwrite (or in-memory demo), Tailwind, and shadcn/ui.

![USDC logo](./public/brand/usdc-logo-light.png)

Logo assets match the USDC brand from `dcim-ico-qn` (`public/brand/usdc-logo-light.png`, `public/usdc-icon.png`).

## Local test (demo mode — default)

```bash
# from the project root
npm install --legacy-peer-deps
npm run dev
```

http://localhost:3000/sign-in

- Email: `demo@local.dev`
- Password: `demo1234`

`.env.local` uses `DEMO_MODE=true` / `NEXT_PUBLIC_DEMO_MODE=true`. Google/GitHub are disabled; data is **in-memory** (not Appwrite) while demo mode is on.

**Why the first click on a page feels slow:** `npm run dev` compiles each route the first time you open it (often ~0.8–5s). The second visit is much faster. Demo API calls themselves are usually <20ms. For production-like speed: `npm run build && npm start`.

## Real Appwrite + Google

Set `DEMO_MODE=false` and `NEXT_PUBLIC_DEMO_MODE=false`, fill every key in `.env.example`, then follow the checklist in the project run notes (Appwrite platform hostname `localhost`, Google redirect = Appwrite callback URI).
