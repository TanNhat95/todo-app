import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

/** Copy Neon URLs from root `.env.local` (neon env pull) into `apps/todo-app-core/.env`. */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const envLocalPath = path.join(root, ".env.local");
if (!fs.existsSync(envLocalPath)) {
  console.error("Missing root .env.local — run: neon env pull");
  process.exit(1);
}
const envLocal = fs.readFileSync(envLocalPath, "utf8");

function get(key) {
  const m = envLocal.match(new RegExp(`^${key}=(.*)$`, "m"));
  if (!m) return "";
  return m[1].trim().replace(/^["']|["']$/g, "");
}

const pooled = get("DATABASE_URL");
const unpooled = get("DATABASE_URL_UNPOOLED") || pooled;
if (!pooled.includes("neon.tech")) {
  console.error("DATABASE_URL in .env.local is not a Neon URL");
  process.exit(1);
}

function set(text, key, val) {
  const line = `${key}="${val.replace(/"/g, "")}"`;
  if (new RegExp(`^${key}=`, "m").test(text)) {
    return text.replace(new RegExp(`^${key}=.*$`, "m"), line);
  }
  return `${text.trimEnd()}\n${line}\n`;
}

const corePath = path.join(root, "apps/todo-app-core/.env");
let core = fs.existsSync(corePath) ? fs.readFileSync(corePath, "utf8") : "";
core = set(core, "DATABASE_URL", pooled);
core = set(core, "DATABASE_URL_UNPOOLED", unpooled);
if (!/^PORT=/m.test(core)) core = set(core, "PORT", "4000");
if (!/^WEB_ORIGIN=/m.test(core)) core = set(core, "WEB_ORIGIN", "http://localhost:3000");
if (!/^COOKIE_SECURE=/m.test(core)) core = set(core, "COOKIE_SECURE", "false");
fs.writeFileSync(corePath, core);

fs.writeFileSync(
  path.join(root, "apps/web/.env.local"),
  [
    "DEMO_MODE=false",
    "NEXT_PUBLIC_DEMO_MODE=false",
    "NEXT_PUBLIC_APP_URL=http://localhost:3000",
    "NEST_API_URL=http://localhost:4000",
    "",
  ].join("\n"),
);

console.log("Wired Neon DATABASE_URL into apps/todo-app-core/.env (pooled + unpooled).");
console.log("Web still uses Nest proxy (DEMO_MODE=false).");
