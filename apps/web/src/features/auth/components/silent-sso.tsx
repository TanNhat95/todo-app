"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader } from "lucide-react";

import { DEMO_MODE } from "@/lib/demo/constants";
import { shouldSkipSilentSsoOnClient } from "@/lib/should-skip-silent-sso";
import { safeNextPath } from "@/lib/safe-next-path";

/**
 * If Keycloak already has an SSO session (user logged into Dashboard first),
 * silently exchange it for a Todo cookie without showing the login form.
 */
export function SilentSso() {
  const searchParams = useSearchParams();
  const [trying, setTrying] = useState(false);

  useEffect(() => {
    if (DEMO_MODE) return;
    if (
      shouldSkipSilentSsoOnClient({
        sso: searchParams.get("sso"),
        oauth: searchParams.get("oauth"),
      })
    ) {
      return;
    }

    const next = safeNextPath(searchParams.get("next"));
    const q = new URLSearchParams({ prompt: "none" });
    if (next) q.set("next", next);

    setTrying(true);
    window.location.replace(`/api/auth/oidc?${q.toString()}`);
  }, [searchParams]);

  if (!trying) return null;

  return (
    <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground py-4">
      <Loader className="size-4 animate-spin" />
      Checking SSO session…
    </div>
  );
}
