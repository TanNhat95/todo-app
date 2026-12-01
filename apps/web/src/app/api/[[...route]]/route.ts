import { Hono } from "hono";
import { handle } from "hono/vercel";
import { NextRequest } from "next/server";

import auth from "@/features/auth/server/route";
import members from "@/features/members/server/route";
import workspaces from "@/features/workspaces/server/route";
import projects from "@/features/projects/server/route";
import tasks from "@/features/tasks/server/route";
import { proxyToNest, shouldUseNestBackend } from "@/lib/nest-proxy";

const app = new Hono().basePath("/api");

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const routes = app
  .route("/auth", auth)
  .route("/members", members)
  .route("/workspaces", workspaces)
  .route("/projects", projects)
  .route("/tasks", tasks);

const honoHandler = handle(app);

async function maybeProxy(req: NextRequest, ctx: { params: { route?: string[] } }) {
  if (shouldUseNestBackend()) {
    return proxyToNest(req, ctx.params.route ?? []);
  }
  return honoHandler(req);
}

export const GET = maybeProxy;
export const POST = maybeProxy;
export const PATCH = maybeProxy;
export const DELETE = maybeProxy;

export type AppType = typeof routes;
