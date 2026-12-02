/**
 * Register Google as a Keycloak identity provider for realm `usdc`.
 * Reads GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET from env (or todo-app-core .env).
 *
 * Google Cloud Console must also allow:
 *   http://localhost:8080/realms/usdc/broker/google/endpoint
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "../../..");

function loadEnvFile(path) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (!m) continue;
    if (!process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
  }
}

loadEnvFile(resolve(root, "apps/todo-app-core/.env"));

const KEYCLOAK = process.env.KEYCLOAK_URL || "http://localhost:8080";
const ADMIN_USER = process.env.KEYCLOAK_ADMIN || "admin";
const ADMIN_PASS = process.env.KEYCLOAK_ADMIN_PASSWORD || "admin";
const REALM = "usdc";
const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

if (!clientId || !clientSecret) {
  console.error("Missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET");
  process.exit(1);
}

const tokenRes = await fetch(
  `${KEYCLOAK}/realms/master/protocol/openid-connect/token`,
  {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "password",
      client_id: "admin-cli",
      username: ADMIN_USER,
      password: ADMIN_PASS,
    }),
  },
);
if (!tokenRes.ok) {
  console.error("Admin login failed", await tokenRes.text());
  process.exit(1);
}
const { access_token } = await tokenRes.json();
const auth = { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" };

const existing = await fetch(
  `${KEYCLOAK}/admin/realms/${REALM}/identity-provider/instances/google`,
  { headers: auth },
);

const body = {
  alias: "google",
  displayName: "Google",
  providerId: "google",
  enabled: true,
  updateProfileFirstLoginMode: "off",
  trustEmail: true,
  storeToken: false,
  addReadTokenRoleOnCreate: false,
  authenticateByDefault: false,
  linkOnly: false,
  firstBrokerLoginFlowAlias: "first broker login",
  config: {
    clientId,
    clientSecret,
    defaultScope: "openid email profile",
    syncMode: "IMPORT",
    useJwksUrl: "true",
    // Ask Google to show account picker again after Keycloak logout.
    prompt: "select_account",
  },
};

const res = existing.ok
  ? await fetch(`${KEYCLOAK}/admin/realms/${REALM}/identity-provider/instances/google`, {
      method: "PUT",
      headers: auth,
      body: JSON.stringify(body),
    })
  : await fetch(`${KEYCLOAK}/admin/realms/${REALM}/identity-provider/instances`, {
      method: "POST",
      headers: auth,
      body: JSON.stringify(body),
    });

if (!res.ok && res.status !== 204) {
  console.error("Register Google IdP failed", res.status, await res.text());
  process.exit(1);
}

console.log(
  existing.ok
    ? "Updated Google IdP on realm usdc"
    : "Created Google IdP on realm usdc",
);
console.log(
  "Add this Authorized redirect URI in Google Cloud Console:",
);
console.log(`  ${KEYCLOAK}/realms/${REALM}/broker/google/endpoint`);
