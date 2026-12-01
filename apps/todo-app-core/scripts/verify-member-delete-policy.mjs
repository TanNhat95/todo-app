import { PrismaClient, TaskStatus } from "@prisma/client";

const p = new PrismaClient();

const john = await p.member.findFirst({
  where: { id: "member-john", deletedAt: null },
});
if (!john) {
  console.log({ ok: false, reason: "member-john not found or already deleted" });
  process.exit(1);
}

const openIds = (
  await p.task.findMany({
    where: {
      workspaceId: john.workspaceId,
      assigneeId: john.id,
      status: { not: TaskStatus.DONE },
    },
    select: { id: true },
  })
).map((t) => t.id);

const doneIds = (
  await p.task.findMany({
    where: {
      workspaceId: john.workspaceId,
      assigneeId: john.id,
      status: TaskStatus.DONE,
    },
    select: { id: true },
  })
).map((t) => t.id);

await p.task.updateMany({
  where: { id: { in: openIds } },
  data: { assigneeId: null },
});
await p.member.update({
  where: { id: john.id },
  data: { deletedAt: new Date() },
});

const openUnassigned = await p.task.count({
  where: { id: { in: openIds }, assigneeId: null },
});
const doneStillJohn = await p.task.count({
  where: { id: { in: doneIds }, assigneeId: john.id },
});
const johnListed = await p.member.count({
  where: { id: john.id, deletedAt: null },
});

// Restore demo seed
await p.member.update({
  where: { id: john.id },
  data: { deletedAt: null },
});
if (openIds.length) {
  await p.task.updateMany({
    where: { id: { in: openIds } },
    data: { assigneeId: john.id },
  });
}

console.log({
  ok: johnListed === 0 && openUnassigned === openIds.length && doneStillJohn === doneIds.length,
  openCount: openIds.length,
  doneCount: doneIds.length,
  openUnassigned,
  doneStillJohn,
  johnHiddenFromList: johnListed === 0,
  restored: true,
});

await p.$disconnect();
