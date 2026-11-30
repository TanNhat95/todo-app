import { endOfMonth, startOfMonth, subMonths } from "date-fns";
import { Prisma, TaskStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

type Scope = { workspaceId: string; projectId?: string; assigneeId?: string };

async function countTasks(
  prisma: PrismaService,
  scope: Scope,
  start: Date,
  end: Date,
  extra: Prisma.TaskWhereInput = {},
) {
  return prisma.task.count({
    where: {
      workspaceId: scope.workspaceId,
      ...(scope.projectId ? { projectId: scope.projectId } : {}),
      createdAt: { gte: start, lte: end },
      ...extra,
    },
  });
}

export async function buildAnalytics(
  prisma: PrismaService,
  scope: Scope & { memberId: string },
) {
  const now = new Date();
  const thisMonthStart = startOfMonth(now);
  const thisMonthEnd = endOfMonth(now);
  const lastMonthStart = startOfMonth(subMonths(now, 1));
  const lastMonthEnd = endOfMonth(subMonths(now, 1));

  const taskCount = await countTasks(prisma, scope, thisMonthStart, thisMonthEnd);
  const lastTaskCount = await countTasks(prisma, scope, lastMonthStart, lastMonthEnd);

  const assignedTaskCount = await countTasks(prisma, scope, thisMonthStart, thisMonthEnd, {
    assigneeId: scope.memberId,
  });
  const lastAssigned = await countTasks(prisma, scope, lastMonthStart, lastMonthEnd, {
    assigneeId: scope.memberId,
  });

  const incompleteTaskCount = await countTasks(prisma, scope, thisMonthStart, thisMonthEnd, {
    status: { not: TaskStatus.DONE },
  });
  const lastIncomplete = await countTasks(prisma, scope, lastMonthStart, lastMonthEnd, {
    status: { not: TaskStatus.DONE },
  });

  const completedTaskCount = await countTasks(prisma, scope, thisMonthStart, thisMonthEnd, {
    status: TaskStatus.DONE,
  });
  const lastCompleted = await countTasks(prisma, scope, lastMonthStart, lastMonthEnd, {
    status: TaskStatus.DONE,
  });

  const overdueTaskCount = await countTasks(prisma, scope, thisMonthStart, thisMonthEnd, {
    status: { not: TaskStatus.DONE },
    dueDate: { lt: now },
  });
  const lastOverdue = await countTasks(prisma, scope, lastMonthStart, lastMonthEnd, {
    status: { not: TaskStatus.DONE },
    dueDate: { lt: now },
  });

  return {
    taskCount,
    taskDifference: taskCount - lastTaskCount,
    assignedTaskCount,
    assignedTaskDifference: assignedTaskCount - lastAssigned,
    completedTaskCount,
    completedTaskDifference: completedTaskCount - lastCompleted,
    incompleteTaskCount,
    incompleteTaskDifference: incompleteTaskCount - lastIncomplete,
    overdueTaskCount,
    overdueTaskDifference: overdueTaskCount - lastOverdue,
  };
}
