"use server";

import { redirect } from "next/navigation";

import { DEMO_MODE } from "@/lib/demo/constants";
import { safeNextPath } from "@/lib/safe-next-path";

/** Nest Google OAuth (proxied via /api when DEMO_MODE=false). */
export async function signUpWithGoogle(next?: string) {
  if (DEMO_MODE) {
    return redirect("/sign-in?oauth=disabled");
  }

  const safe = safeNextPath(next ?? null);
  if (safe) {
    return redirect(`/api/auth/google?next=${encodeURIComponent(safe)}`);
  }

  return redirect("/api/auth/google");
}

/** Keycloak OIDC (BFF) — local SSO entry for Todo. */
export async function signInWithOidc(next?: string) {
  if (DEMO_MODE) {
    return redirect("/sign-in?oauth=disabled");
  }

  const safe = safeNextPath(next ?? null);
  if (safe) {
    return redirect(`/api/auth/oidc?next=${encodeURIComponent(safe)}`);
  }

  return redirect("/api/auth/oidc");
}

/** GitHub OAuth not wired on Nest yet. */
export async function signUpWithGithub() {
  return redirect("/sign-in?oauth=disabled");
}
