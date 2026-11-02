"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { OAuthProvider } from "node-appwrite";

import { createAdminClient } from "@/lib/appwrite";
import { DEMO_MODE } from "@/lib/demo/constants";

export async function signUpWithGithub() {
  if (DEMO_MODE) {
    return redirect("/sign-in?oauth=disabled");
  }

  const { account } = await createAdminClient();

  const origin = headers().get("origin");

  const redirectUrl = await account.createOAuth2Token(
    OAuthProvider.Github,
    `${origin}/oauth`,
    `${origin}/sign-up`,
  );

  return redirect(redirectUrl);
};

export async function signUpWithGoogle() {
  if (DEMO_MODE) {
    return redirect("/sign-in?oauth=disabled");
  }

  const { account } = await createAdminClient();

  const origin = headers().get("origin");

  const redirectUrl = await account.createOAuth2Token(
    OAuthProvider.Google,
    `${origin}/oauth`,
    `${origin}/sign-up`,
  );

  return redirect(redirectUrl);
};
