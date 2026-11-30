import { MemberRole, PrismaClient, TaskStatus } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.member.deleteMany();
  await prisma.workspace.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("demo1234", 10);

  const admin = await prisma.user.create({
    data: {
      id: "demo-user-admin",
      name: "Demo User",
      email: "demo@local.dev",
      passwordHash,
    },
  });
  const john = await prisma.user.create({
    data: {
      id: "demo-user-john",
      name: "John",
      email: "john@local.dev",
      passwordHash,
    },
  });
  const sara = await prisma.user.create({
    data: {
      id: "demo-user-sara",
      name: "Sara",
      email: "sara@local.dev",
      passwordHash,
    },
  });

  const workspace = await prisma.workspace.create({
    data: {
      id: "ws-usdc-dc",
      name: "USDC Data Center",
      userId: admin.id,
      inviteCode: "USDC2026",
      imageUrl: "",
    },
  });

  const memberAdmin = await prisma.member.create({
    data: {
      id: "member-admin",
      userId: admin.id,
      workspaceId: workspace.id,
      role: MemberRole.ADMIN,
    },
  });
  const memberJohn = await prisma.member.create({
    data: {
      id: "member-john",
      userId: john.id,
      workspaceId: workspace.id,
      role: MemberRole.MEMBER,
    },
  });
  const memberSara = await prisma.member.create({
    data: {
      id: "member-sara",
      userId: sara.id,
      workspaceId: workspace.id,
      role: MemberRole.MEMBER,
    },
  });

  const facilities = await prisma.project.create({
    data: {
      id: "project-facilities",
      name: "Rack · Power · Cooling",
      workspaceId: workspace.id,
    },
  });
  const opsNet = await prisma.project.create({
    data: {
      id: "project-ops-net",
      name: "Monitoring · Network",
      workspaceId: workspace.id,
    },
  });

  const facilityTasks = [
    ["Commission Row A PDU firmware", TaskStatus.DONE, memberJohn.id, "2026-11-18"],
    ["CRAC-03 quarterly maintenance", TaskStatus.IN_REVIEW, memberAdmin.id, "2026-11-28"],
    ["Rack density plan — Hall B Phase 2", TaskStatus.IN_PROGRESS, memberSara.id, "2026-12-05"],
    ["UPS battery string impedance test", TaskStatus.TODO, memberJohn.id, "2026-12-08"],
    ["Raise ticket: raised-floor tile warp near Cage 12", TaskStatus.TODO, memberAdmin.id, "2026-12-12"],
    ["Chiller plant capacity forecast Q1", TaskStatus.BACKLOG, memberSara.id, "2026-12-18"],
    ["Generator weekly no-load run — Gen-2", TaskStatus.BACKLOG, memberJohn.id, "2026-12-22"],
  ] as const;

  let pos = 1000;
  for (const [name, status, assigneeId, due] of facilityTasks) {
    await prisma.task.create({
      data: {
        name,
        status,
        workspaceId: workspace.id,
        projectId: facilities.id,
        assigneeId,
        dueDate: new Date(`${due}T00:00:00.000Z`),
        position: pos,
        description: "",
      },
    });
    pos += 1000;
  }

  const netTasks = [
    ["Calibrate aisle temp/humidity sensors Row C", TaskStatus.DONE, memberSara.id, "2026-11-14"],
    ["Close NOC ticket: spine flap on leaf-07", TaskStatus.DONE, memberAdmin.id, "2026-11-24"],
    ["DCIM alert thresholds — PUE & humidity", TaskStatus.IN_REVIEW, memberJohn.id, "2026-12-03"],
    ["Deploy leak-detection zones under CRAC pans", TaskStatus.IN_PROGRESS, memberSara.id, "2026-12-09"],
    ["Firewall rule review — OOB management VRF", TaskStatus.TODO, memberAdmin.id, "2026-12-11"],
    ["SNMP trap storm after UPS firmware — triage", TaskStatus.TODO, memberJohn.id, "2026-12-15"],
    ["Camera NVR storage capacity check", TaskStatus.BACKLOG, memberSara.id, "2026-12-20"],
    ["Cross-connect ticket queue cleanup", TaskStatus.BACKLOG, memberAdmin.id, "2026-12-28"],
  ] as const;

  pos = 1000;
  for (const [name, status, assigneeId, due] of netTasks) {
    await prisma.task.create({
      data: {
        name,
        status,
        workspaceId: workspace.id,
        projectId: opsNet.id,
        assigneeId,
        dueDate: new Date(`${due}T00:00:00.000Z`),
        position: pos,
        description: "",
      },
    });
    pos += 1000;
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
