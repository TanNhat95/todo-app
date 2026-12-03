import { NextRequest } from "next/server";

const NEST_URL = process.env.NEST_API_URL || "http://localhost:4000";

/** Hop-by-hop / encoding headers must not be re-emitted when we rewrap the body. */
const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "content-encoding",
  "content-length",
  // Nest CORS is for browser→Railway. Browser→Vercel is same-origin; forwarding
  // these can make Chromium surface a CORS failure ("Failed to fetch") even
  // when Network shows 2xx from Nest.
  "access-control-allow-origin",
  "access-control-allow-credentials",
  "access-control-allow-headers",
  "access-control-allow-methods",
  "access-control-expose-headers",
  "access-control-max-age",
]);

/** Forward /api/* to Nest todo-app-core when DEMO_MODE is off. */
export async function proxyToNest(req: NextRequest, path: string[]) {
  const url = new URL(req.url);
  const target = new URL(`/api/${path.join("/")}${url.search}`, NEST_URL);

  const headers = new Headers(req.headers);
  headers.delete("host");
  headers.delete("content-length");
  // Avoid double-compression / length mismatches through the BFF.
  headers.delete("accept-encoding");

  const init: RequestInit = {
    method: req.method,
    headers,
    redirect: "manual",
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.arrayBuffer();
  }

  const upstream = await fetch(target, init);
  // Buffer so we control Content-Length and drop Nest encoding/CORS headers.
  const body = await upstream.arrayBuffer();

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (HOP_BY_HOP.has(key.toLowerCase())) return;
    if (key.toLowerCase() === "set-cookie") return;
    responseHeaders.append(key, value);
  });

  const setCookies =
    typeof upstream.headers.getSetCookie === "function"
      ? upstream.headers.getSetCookie()
      : [];
  for (const cookie of setCookies) {
    responseHeaders.append("set-cookie", cookie);
  }

  return new Response(body, {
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
