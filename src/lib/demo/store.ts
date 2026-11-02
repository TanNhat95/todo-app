import { DEMO_MEMBERS_ID, DEMO_PROJECTS_ID, DEMO_TASKS_ID, DEMO_USER_EMAIL, DEMO_USER_ID, DEMO_USER_NAME, DEMO_WORKSPACES_ID } from "./constants";

export type DemoDoc = Record<string, unknown> & {
  $id: string;
  $createdAt: string;
  $updatedAt: string;
};

type DemoUser = {
  $id: string;
  name: string;
  email: string;
  password: string;
  prefs: Record<string, unknown>;
};

type DemoState = {
  users: DemoUser[];
  collections: Record<string, DemoDoc[]>;
  files: Record<string, { $id: string; dataUrl: string }>;
};

/** Bump when seed content changes so a warm Next.js process picks up new demo data. */
const globalKey = "__todo_demo_store_v1__";

function now() {
  return new Date().toISOString();
}

function seed(): DemoState {
  const workspaceId = "ws-usdc-dc";
  const memberAdminId = "member-admin";
  const memberJohnId = "member-john";
  const memberSaraId = "member-sara";
  const projectFacilitiesId = "project-facilities";
  const projectOpsNetId = "project-ops-net";

  const users: DemoUser[] = [
    {
      $id: DEMO_USER_ID,
      name: DEMO_USER_NAME,
      email: DEMO_USER_EMAIL,
      password: "demo1234",
      prefs: {},
    },
    {
      $id: "demo-user-john",
      name: "John",
      email: "john@local.dev",
      password: "demo1234",
      prefs: {},
    },
    {
      $id: "demo-user-sara",
      name: "Sara",
      email: "sara@local.dev",
      password: "demo1234",
      prefs: {},
    },
  ];

  const workspaces: DemoDoc[] = [
    {
      $id: workspaceId,
      $createdAt: "2026-11-02T09:00:00.000Z",
      $updatedAt: "2026-11-02T09:00:00.000Z",
      name: "USDC Data Center",
      userId: DEMO_USER_ID,
      imageUrl: "",
      inviteCode: "USDC2026",
    },
  ];

  const members: DemoDoc[] = [
    {
      $id: memberAdminId,
      $createdAt: "2026-11-02T09:05:00.000Z",
      $updatedAt: "2026-11-02T09:05:00.000Z",
      userId: DEMO_USER_ID,
      workspaceId,
      role: "ADMIN",
    },
    {
      $id: memberJohnId,
      $createdAt: "2026-11-03T10:00:00.000Z",
      $updatedAt: "2026-11-03T10:00:00.000Z",
      userId: "demo-user-john",
      workspaceId,
      role: "MEMBER",
    },
    {
      $id: memberSaraId,
      $createdAt: "2026-11-04T11:00:00.000Z",
      $updatedAt: "2026-11-04T11:00:00.000Z",
      userId: "demo-user-sara",
      workspaceId,
      role: "MEMBER",
    },
  ];

  const projects: DemoDoc[] = [
    {
      $id: projectFacilitiesId,
      $createdAt: "2026-11-05T08:00:00.000Z",
      $updatedAt: "2026-11-05T08:00:00.000Z",
      workspaceId,
      name: "Rack · Power · Cooling",
      imageUrl: "",
    },
    {
      $id: projectOpsNetId,
      $createdAt: "2026-11-06T08:00:00.000Z",
      $updatedAt: "2026-11-06T08:00:00.000Z",
      workspaceId,
      name: "Monitoring · Network",
      imageUrl: "",
    },
  ];

  const tasks: DemoDoc[] = [
    // Rack · Power · Cooling — facilities / capacity
    {
      $id: "task-f1",
      $createdAt: "2026-11-08T10:00:00.000Z",
      $updatedAt: "2026-11-20T10:00:00.000Z",
      workspaceId,
      name: "Commission Row A PDU firmware",
      projectId: projectFacilitiesId,
      assigneeId: memberJohnId,
      description: "Flash latest firmware on Row A intelligent PDUs and verify outlet mapping.",
      dueDate: "2026-11-18T00:00:00.000Z",
      status: "DONE",
      position: 1000,
    },
    {
      $id: "task-f2",
      $createdAt: "2026-11-12T10:00:00.000Z",
      $updatedAt: "2026-11-28T10:00:00.000Z",
      workspaceId,
      name: "CRAC-03 quarterly maintenance",
      projectId: projectFacilitiesId,
      assigneeId: memberAdminId,
      description: "Filter change, condenser check, and log condenser pressures for CRAC-03.",
      dueDate: "2026-11-28T00:00:00.000Z",
      status: "IN_REVIEW",
      position: 2000,
    },
    {
      $id: "task-f3",
      $createdAt: "2026-11-18T10:00:00.000Z",
      $updatedAt: "2026-12-01T09:00:00.000Z",
      workspaceId,
      name: "Rack density plan — Hall B Phase 2",
      projectId: projectFacilitiesId,
      assigneeId: memberSaraId,
      description: "kW/rack model for new GPU cabinets; flag hot-aisle containment gaps.",
      dueDate: "2026-12-05T00:00:00.000Z",
      status: "IN_PROGRESS",
      position: 3000,
    },
    {
      $id: "task-f4",
      $createdAt: "2026-11-22T10:00:00.000Z",
      $updatedAt: "2026-11-22T10:00:00.000Z",
      workspaceId,
      name: "UPS battery string impedance test",
      projectId: projectFacilitiesId,
      assigneeId: memberJohnId,
      description: "Measure strings A/B; replace cells above threshold before Dec load test.",
      dueDate: "2026-12-08T00:00:00.000Z",
      status: "TODO",
      position: 4000,
    },
    {
      $id: "task-f5",
      $createdAt: "2026-11-25T10:00:00.000Z",
      $updatedAt: "2026-11-25T10:00:00.000Z",
      workspaceId,
      name: "Raise ticket: raised-floor tile warp near Cage 12",
      projectId: projectFacilitiesId,
      assigneeId: memberAdminId,
      description: "Safety trip hazard reported by night ops — schedule tile replacement.",
      dueDate: "2026-12-12T00:00:00.000Z",
      status: "TODO",
      position: 5000,
    },
    {
      $id: "task-f6",
      $createdAt: "2026-11-27T10:00:00.000Z",
      $updatedAt: "2026-11-27T10:00:00.000Z",
      workspaceId,
      name: "Chiller plant capacity forecast Q1",
      projectId: projectFacilitiesId,
      assigneeId: memberSaraId,
      description: "Project cooling headroom vs planned rack installs through March.",
      dueDate: "2026-12-18T00:00:00.000Z",
      status: "BACKLOG",
      position: 6000,
    },
    {
      $id: "task-f7",
      $createdAt: "2026-12-01T08:00:00.000Z",
      $updatedAt: "2026-12-01T08:00:00.000Z",
      workspaceId,
      name: "Generator weekly no-load run — Gen-2",
      projectId: projectFacilitiesId,
      assigneeId: memberJohnId,
      description: "30-minute exercise; confirm ATS transfer logs and fuel level.",
      dueDate: "2026-12-22T00:00:00.000Z",
      status: "BACKLOG",
      position: 7000,
    },

    // Monitoring · Network — sensors, tickets, connectivity
    {
      $id: "task-n1",
      $createdAt: "2026-11-07T10:00:00.000Z",
      $updatedAt: "2026-11-15T10:00:00.000Z",
      workspaceId,
      name: "Calibrate aisle temp/humidity sensors Row C",
      projectId: projectOpsNetId,
      assigneeId: memberSaraId,
      description: "Cross-check probe offsets against handheld meter; push corrected baselines.",
      dueDate: "2026-11-14T00:00:00.000Z",
      status: "DONE",
      position: 1000,
    },
    {
      $id: "task-n2",
      $createdAt: "2026-11-10T10:00:00.000Z",
      $updatedAt: "2026-11-24T10:00:00.000Z",
      workspaceId,
      name: "Close NOC ticket: spine flap on leaf-07",
      projectId: projectOpsNetId,
      assigneeId: memberAdminId,
      description: "Root-cause optics / SFP; document MTTR in incident channel.",
      dueDate: "2026-11-24T00:00:00.000Z",
      status: "DONE",
      position: 2000,
    },
    {
      $id: "task-n3",
      $createdAt: "2026-11-16T10:00:00.000Z",
      $updatedAt: "2026-11-30T10:00:00.000Z",
      workspaceId,
      name: "DCIM alert thresholds — PUE & humidity",
      projectId: projectOpsNetId,
      assigneeId: memberJohnId,
      description: "Tune warning/critical bands so night shift is not flooded with noise.",
      dueDate: "2026-12-03T00:00:00.000Z",
      status: "IN_REVIEW",
      position: 3000,
    },
    {
      $id: "task-n4",
      $createdAt: "2026-11-20T10:00:00.000Z",
      $updatedAt: "2026-12-01T10:00:00.000Z",
      workspaceId,
      name: "Deploy leak-detection zones under CRAC pans",
      projectId: projectOpsNetId,
      assigneeId: memberSaraId,
      description: "Wire new rope sensors into BMS; verify map overlays in DCIM.",
      dueDate: "2026-12-09T00:00:00.000Z",
      status: "IN_PROGRESS",
      position: 4000,
    },
    {
      $id: "task-n5",
      $createdAt: "2026-11-26T10:00:00.000Z",
      $updatedAt: "2026-11-26T10:00:00.000Z",
      workspaceId,
      name: "Firewall rule review — OOB management VRF",
      projectId: projectOpsNetId,
      assigneeId: memberAdminId,
      description: "Audit allow-lists for PDU / BMS / camera controllers.",
      dueDate: "2026-12-11T00:00:00.000Z",
      status: "TODO",
      position: 5000,
    },
    {
      $id: "task-n6",
      $createdAt: "2026-11-29T10:00:00.000Z",
      $updatedAt: "2026-11-29T10:00:00.000Z",
      workspaceId,
      name: "SNMP trap storm after UPS firmware — triage",
      projectId: projectOpsNetId,
      assigneeId: memberJohnId,
      description: "Suppress duplicate traps; open vendor ticket if firmware bug confirmed.",
      dueDate: "2026-12-15T00:00:00.000Z",
      status: "TODO",
      position: 6000,
    },
    {
      $id: "task-n7",
      $createdAt: "2026-12-01T09:30:00.000Z",
      $updatedAt: "2026-12-01T09:30:00.000Z",
      workspaceId,
      name: "Camera NVR storage capacity check",
      projectId: projectOpsNetId,
      assigneeId: memberSaraId,
      description: "Confirm 90-day retention headroom before holiday peak staffing.",
      dueDate: "2026-12-20T00:00:00.000Z",
      status: "BACKLOG",
      position: 7000,
    },
    {
      $id: "task-n8",
      $createdAt: "2026-12-01T11:00:00.000Z",
      $updatedAt: "2026-12-01T11:00:00.000Z",
      workspaceId,
      name: "Cross-connect ticket queue cleanup",
      projectId: projectOpsNetId,
      assigneeId: memberAdminId,
      description: "Close stale MMRs; sync inventory labels with patch panels.",
      dueDate: "2026-12-28T00:00:00.000Z",
      status: "BACKLOG",
      position: 8000,
    },
  ];

  return {
    users,
    collections: {
      [DEMO_WORKSPACES_ID]: workspaces,
      [DEMO_MEMBERS_ID]: members,
      [DEMO_PROJECTS_ID]: projects,
      [DEMO_TASKS_ID]: tasks,
    },
    files: {},
  };
}

export function getDemoStore(): DemoState {
  const g = globalThis as typeof globalThis & { [globalKey]?: DemoState };
  if (!g[globalKey]) {
    g[globalKey] = seed();
  }
  return g[globalKey]!;
}

export function resetDemoStore() {
  const g = globalThis as typeof globalThis & { [globalKey]?: DemoState };
  g[globalKey] = seed();
}

export function createDemoId() {
  return `demo_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

export function stampDoc(data: Record<string, unknown>, id?: string): DemoDoc {
  const timestamp = now();
  return {
    ...data,
    $id: id || createDemoId(),
    $createdAt: timestamp,
    $updatedAt: timestamp,
  };
}

export function touchDoc(doc: DemoDoc, data: Record<string, unknown>): DemoDoc {
  return {
    ...doc,
    ...data,
    $updatedAt: now(),
  };
}
