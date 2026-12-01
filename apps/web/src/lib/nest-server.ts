import "server-only";

import { cookies } from "next/headers";

import { AUTH_COOKIE } from "@/features/auth/constants";

const NEST_URL = process.env.NEST_API_URL || "http://localhost:4000";

/** Server-side fetch to Nest with the browser `todo-session` cookie. */
export async function nestServerFetch(path: string, init?: RequestInit) {
  const token = cookies().get(AUTH_COOKIE)?.value;
  const headers = new Headers(init?.headers);
  if (token) {
    headers.set("cookie", `${AUTH_COOKIE}=${token}`);
  }

  return fetch(new URL(path, NEST_URL), {
    ...init,
    headers,
    cache: "no-store",
  });
}
