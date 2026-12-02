/**
 * Pure OIDC/SSO helpers — kept free of Nest deps so unit tests can cover
 * open-redirect and silent-SSO side effects without booting the app.
 */

export const TODO_SSO_SUPPRESS_COOKIE = "todo-sso-suppress";

/** Reject open redirects: only same-origin relative paths. */
export function safeNextPath(value?: string | null): string | null {
  if (!value) return null;
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return null;
  }
  if (
    !decoded.startsWith("/") ||
    decoded.startsWith("//") ||
    decoded.includes("://") ||
    decoded.includes("\\")
  ) {
    return null;
  }
  return decoded;
}

/** After local logout, silent SSO must not bounce the user back in. */
export function shouldBlockSilentSso(
  prompt: string | undefined,
  suppressCookie: string | undefined,
): boolean {
  return prompt?.trim() === "none" && suppressCookie === "1";
}

export function isSilentPrompt(prompt: string | undefined): boolean {
  return prompt?.trim() === "none";
}

/** Frontend: skip silent SSO when user just logged out or OAuth failed. */
export function shouldSkipSilentSsoOnClient(params: {
  sso?: string | null;
  oauth?: string | null;
}): boolean {
  return (
    params.sso === "0" || params.oauth === "failed" || params.oauth === "disabled"
  );
}

/**
 * Peer-logout `continue` may only be our Keycloak end-session URL
 * (prevents open redirect when chaining logout-everywhere across apps).
 */
export function safeKeycloakLogoutContinue(
  continueUrl: string | undefined,
  issuer: string,
): string | null {
  if (!continueUrl || !issuer.trim()) return null;
  let decoded = continueUrl;
  try {
    decoded = decodeURIComponent(continueUrl);
  } catch {
    return null;
  }
  let url: URL;
  try {
    url = new URL(decoded);
  } catch {
    return null;
  }
  const base = issuer.replace(/\/$/, "");
  const expectedPath = `${new URL(base).pathname.replace(/\/$/, "")}/protocol/openid-connect/logout`;
  if (url.origin !== new URL(base).origin) return null;
  if (url.pathname.replace(/\/$/, "") !== expectedPath.replace(/\/$/, "")) return null;
  return url.toString();
}

/** Build Keycloak end-session URL for this client. */
export function keycloakLogoutUrl(input: {
  issuer: string;
  clientId: string;
  postLogoutRedirectUri: string;
}): string {
  const params = new URLSearchParams({
    client_id: input.clientId,
    post_logout_redirect_uri: input.postLogoutRedirectUri,
  });
  return `${input.issuer.replace(/\/$/, "")}/protocol/openid-connect/logout?${params}`;
}
