// Opt-in only. Default / normal run keeps these unset or false → real Appwrite.
export const DEMO_MODE =
  process.env.DEMO_MODE === "true" ||
  process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const DEMO_DATABASE_ID = "demo-database";
export const DEMO_WORKSPACES_ID = "demo-workspaces";
export const DEMO_MEMBERS_ID = "demo-members";
export const DEMO_PROJECTS_ID = "demo-projects";
export const DEMO_TASKS_ID = "demo-tasks";
export const DEMO_IMAGES_BUCKET_ID = "demo-images";

export const DEMO_USER_ID = "demo-user-admin";
export const DEMO_USER_EMAIL = "demo@local.dev";
export const DEMO_USER_NAME = "Demo User";
export const DEMO_USER_PASSWORD = "demo1234";

export const DEMO_SESSION_SECRET = "demo-session-secret";
