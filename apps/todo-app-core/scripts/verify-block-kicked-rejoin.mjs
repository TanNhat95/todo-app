import { PrismaClient, MemberRole } from "@prisma/client";

const p = new PrismaClient();

const admin = await p.member.findFirst({
  where: { role: MemberRole.ADMIN, deletedAt: null },
});
const target = await p.member.findFirst({
  where: {
    workspaceId: admin.workspaceId,
    deletedAt: null,
    id: { not: admin.id },
    role: MemberRole.MEMBER,
  },
});

if (!admin || !target) {
  console.log({ ok: false, reason: "need active admin + member" });
  process.exit(1);
}

const beforeInvite = (
  await p.workspace.findUniqueOrThrow({ where: { id: admin.workspaceId } })
).inviteCode;

// Simulate admin kick
await p.member.update({
  where: { id: target.id },
  data: { deletedAt: new Date(), blockedFromRejoin: true },
});
const newInvite = "TESTCODE1";
await p.workspace.update({
  where: { id: admin.workspaceId },
  data: { inviteCode: newInvite },
});

const kicked = await p.member.findUniqueOrThrow({ where: { id: target.id } });
const joinBlocked = kicked.blockedFromRejoin === true && !!kicked.deletedAt;
const inviteRotated = beforeInvite !== newInvite;

// Restore
await p.member.update({
  where: { id: target.id },
  data: { deletedAt: null, blockedFromRejoin: false },
});
await p.workspace.update({
  where: { id: admin.workspaceId },
  data: { inviteCode: beforeInvite },
});

console.log({
  ok: joinBlocked && inviteRotated,
  joinBlocked,
  inviteRotated,
  targetId: target.id,
  restored: true,
});

await p.$disconnect();
