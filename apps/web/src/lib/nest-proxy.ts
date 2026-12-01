import { NextRequest } from "next/server";

const NEST_URL = process.env.NEST_API_URL || "http://localhost:4000";

/** Forward /api/* to Nest todo-app-core when DEMO_MODE is off. */
export async function proxyToNest(req: NextRequest, path: string[]) {
  const url = new URL(req.url);
  const target = new URL(`/api/${path.join("/")}${url.search}`, NEST_URL);

  const headers = new Headers(req.headers);
  headers.delete("host");
  headers.delete("content-length");

  const init: RequestInit = {
    method: req.method,
    headers,
    redirect: "manual",
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.arrayBuffer();
  }

  const upstream = await fetch(target, init);
  const responseHeaders = new Headers(upstream.headers);
  // Node fetch can drop Set-Cookie when copying Headers; re-attach explicitly.
  responseHeaders.delete("set-cookie");
  const setCookies =
    typeof upstream.headers.getSetCookie === "function"
      ? upstream.headers.getSetCookie()
      : [];
  for (const cookie of setCookies) {
    responseHeaders.append("set-cookie", cookie);
  }
  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export function shouldUseNestBackend() {
  return (
    process.env.DEMO_MODE !== "true" &&
    process.env.NEXT_PUBLIC_DEMO_MODE !== "true"
  );
}
