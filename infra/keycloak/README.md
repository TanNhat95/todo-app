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

Google IdP federation: configure later in Keycloak Admin → Identity providers → Google (use the same Google OAuth client as Todo, with an extra redirect URI for Keycloak).

## Stop

```bash
docker compose down
```
