/** Skip silent SSO after local logout or OAuth failure. */
export function shouldSkipSilentSsoOnClient(params: {
  sso?: string | null;
  oauth?: string | null;
}): boolean {
  return (
    params.sso === "0" || params.oauth === "failed" || params.oauth === "disabled"
  );
}
