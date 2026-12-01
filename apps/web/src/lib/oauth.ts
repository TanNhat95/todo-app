"use server";

import { redirect } from "next/navigation";

import { DEMO_MODE } from "@/lib/demo/constants";

/** Nest Google OAuth (proxied via /api when DEMO_MODE=false). */
export async function signUpWithGoogle() {
  if (DEMO_MODE) {
    return redirect("/sign-in?oauth=disabled");
  }

  return redirect("/api/auth/google");
}

/** GitHub OAuth not wired on Nest yet. */
export async function signUpWithGithub() {
  return redirect("/sign-in?oauth=disabled");
}
