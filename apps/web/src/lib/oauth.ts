"use server";

import { redirect } from "next/navigation";

import { DEMO_MODE } from "@/lib/demo/constants";
import { safeNextPath } from "@/lib/safe-next-path";

/**
 * Google via Keycloak OIDC (shared SSO session with DCIM).
 * Direct Google OAuth would not create a Keycloak session across apps.
 */
export async function signUpWithGoogle(next?: string) {
  if (DEMO_MODE) {
    return redirect("/sign-in?oauth=disabled");
  }

  const safe = safeNextPath(next ?? null);
  const q = new URLSearchParams({ hint: "google" });
  if (safe) q.set("next", safe);
  return redirect(`/api/auth/oidc?${q.toString()}`);
}

/** GitHub OAuth not wired on Nest yet. */
export async function signUpWithGithub() {
  return redirect("/sign-in?oauth=disabled");
}
