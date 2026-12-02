# Local Keycloak (USDC SSO)

## Run

```bash
# Docker Desktop must be running
cd infra/keycloak
docker compose up -d
```

- Admin console: http://localhost:8080 (admin / admin)
- Realm: `usdc`
- Test users: `demo@local.dev` / `demo1234`, `john@local.dev` / `demo1234`

## Clients

| Client ID | Secret | Redirect |
| --- | --- | --- |
| `todo-app` | `todo-app-local-secret` | `http://localhost:3000/api/auth/oidc/callback` |
| `dashboard-app` | `dashboard-app-local-secret` | `http://localhost:8788/auth/oidc/callback` |

### Google IdP (shared SSO)

```bash
# from repo root — uses GOOGLE_* from apps/todo-app-core/.env
node infra/keycloak/scripts/register-google-idp.mjs
```

In Google Cloud Console → OAuth client, add Authorized redirect URI:

`http://localhost:8080/realms/usdc/broker/google/endpoint`

Both Todo and DCIM “Login with Google” go through Keycloak (`kc_idp_hint=google`) so a Google login on one app SSOs into the other.

## Stop

```bash
docker compose down
```
