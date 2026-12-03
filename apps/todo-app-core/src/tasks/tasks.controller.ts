import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { TaskStatus } from "@prisma/client";
import { AuthGuard } from "../auth/auth.guard";
import { getMember } from "../common/members.util";
import { doc } from "../common/serialize";
import { PrismaService } from "../prisma/prisma.service";

type Authed = { user: { $id: string } };

@Controller("api/tasks")
@UseGuards(AuthGuard)
export class TasksController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(
    @Req() req: Authed,
    @Query("workspaceId") workspaceId: string,
    @Query("projectId") projectId?: string,
    @Query("assigneeId") assigneeId?: string,
    @Query("status") status?: TaskStatus,
    @Query("search") search?: string,
    @Query("dueDate") dueDate?: string,
  ) {
    const member = await getMember(this.prisma, workspaceId, req.user.$id);
    if (!member) throw new UnauthorizedException("Unauthorized");

    const rows = await this.prisma.task.findMany({
      where: {
        workspaceId,
        ...(projectId ? { projectId } : {}),
        ...(assigneeId ? { assigneeId } : {}),
        ...(status ? { status } : {}),
        ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
        // FE DatePicker sends local-midnight as ISO (e.g. Bangkok Dec 5 →
        // 2026-12-04T17:00:00.000Z). Match the full local calendar day, not
        // an exact timestamp (alarm dueDates are startedAt + SLA).
        ...dueDateDayRange(dueDate),
      },
      orderBy: { createdAt: "desc" },
      include: {
        project: true,
      },
    });

    const memberIds = [
      ...new Set(rows.map((t) => t.assigneeId).filter((id): id is string => Boolean(id))),
    ];
    const assignees = memberIds.length
      ? await this.prisma.member.findMany({
          where: { id: { in: memberIds } },
          include: { user: true },
        })
      : [];
    const assigneeMap = new Map(assignees.map((m) => [m.id, m]));

    const documents = rows.map((task) => {
      const { project, ...taskRow } = task;
      const assignee = task.assigneeId ? assigneeMap.get(task.assigneeId) : undefined;
      return {
        ...doc(taskRow, {
          dueDate: task.dueDate?.toISOString() ?? null,
          project: doc(project),
          assignee: assignee
            ? {
                $id: assignee.id,
                $createdAt: assignee.createdAt.toISOString(),
                $updatedAt: assignee.updatedAt.toISOString(),
                userId: assignee.userId,
                workspaceId: assignee.workspaceId,
                role: assignee.role,
                name: assignee.user.name || assignee.user.email,
                email: assignee.user.email,
              }
            : {
                $id: "unassigned",
                $createdAt: task.createdAt.toISOString(),
                $updatedAt: task.updatedAt.toISOString(),
                userId: "",
                workspaceId: task.workspaceId,
                role: "MEMBER",
                name: "Unassigned",
                email: "",
              },
        }),
      };
    });

    return { data: { documents, total: documents.length } };
  }

  @Post("bulk-update")
  async bulkUpdate(
    @Req() req: Authed,
    @Body() body: { tasks?: Array<{ $id: string; status: TaskStatus; position: number }> },
  ) {
    const tasks = body.tasks ?? [];
    if (tasks.length === 0) return { data: [] };

    const existing = await this.prisma.task.findMany({
      where: { id: { in: tasks.map((t) => t.$id) } },
    });
    const workspaceIds = new Set(existing.map((t) => t.workspaceId));
    if (workspaceIds.size !== 1) {
      return { error: "All tasks must belong to the same workspace" };
    }
    const workspaceId = [...workspaceIds][0];
    const member = await getMember(this.prisma, workspaceId, req.user.$id);
    if (!member) throw new UnauthorizedException("Unauthorized");

    const updated = await Promise.all(
      tasks.map((t) =>
        this.prisma.task.update({
          where: { id: t.$id },
          data: { status: t.status, position: t.position },
        }),
      ),
    );

    return {
      data: updated.map((task) => doc(task, { dueDate: task.dueDate?.toISOString() ?? null })),
    };
  }

  @Post()
  async create(
    @Req() req: Authed,
    @Body()
    body: {
      name?: string;
      status?: TaskStatus;
      workspaceId?: string;
      projectId?: string;
      dueDate?: string;
      assigneeId?: string;
    },
  ) {
    const workspaceId = body.workspaceId ?? "";
    const member = await getMember(this.prisma, workspaceId, req.user.$id);
    if (!member) throw new UnauthorizedException("Unauthorized");

    const status = body.status ?? TaskStatus.TODO;
    const top = await this.prisma.task.findFirst({
      where: { workspaceId, status },
      orderBy: { position: "asc" },
    });
    const position = top ? top.position + 1000 : 1000;

    const task = await this.prisma.task.create({
      data: {
        name: body.name?.trim() || "Untitled",
        status,
        workspaceId,
        projectId: body.projectId!,
        assigneeId: body.assigneeId || member.id,
        dueDate: body.dueDate ? new Date(body.dueDate) : null,
        position,
      },
    });

    return { data: doc(task, { dueDate: task.dueDate?.toISOString() ?? null }) };
  }

  @Get(":taskId")
  async getOne(@Req() req: Authed, @Param("taskId") taskId: string) {
    const task = await this.prisma.task.findUniqueOrThrow({
      where: { id: taskId },
      include: { project: true },
    });
    const currentMember = await getMember(this.prisma, task.workspaceId, req.user.$id);
    if (!currentMember) throw new UnauthorizedException("Unauthorized");

    const assignee = task.assigneeId
      ? await this.prisma.member.findUnique({
          where: { id: task.assigneeId },
          include: { user: true },
        })
      : null;

    const { project, ...taskRow } = task;

    return {
      data: {
        ...doc(taskRow, { dueDate: task.dueDate?.toISOString() ?? null }),
        project: doc(project),
        assignee: assignee
          ? {
              $id: assignee.id,
              $createdAt: assignee.createdAt.toISOString(),
              $updatedAt: assignee.updatedAt.toISOString(),
              userId: assignee.userId,
              workspaceId: assignee.workspaceId,
              role: assignee.role,
              name: assignee.user.name || assignee.user.email,
              email: assignee.user.email,
            }
          : {
              $id: "unassigned",
              $createdAt: task.createdAt.toISOString(),
              $updatedAt: task.updatedAt.toISOString(),
              userId: "",
              workspaceId: task.workspaceId,
              role: "MEMBER",
              name: "Unassigned",
              email: "",
            },
      },
    };
  }

  @Patch(":taskId")
  async update(
    @Req() req: Authed,
    @Param("taskId") taskId: string,
    @Body()
    body: {
      name?: string;
      status?: TaskStatus;
      description?: string;
      projectId?: string;
      dueDate?: string | null;
      assigneeId?: string | null;
    },
  ) {
    const existing = await this.prisma.task.findUniqueOrThrow({ where: { id: taskId } });
    const member = await getMember(this.prisma, existing.workspaceId, req.user.$id);
    if (!member) throw new UnauthorizedException("Unauthorized");

    const task = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.projectId !== undefined ? { projectId: body.projectId } : {}),
        ...(body.assigneeId !== undefined
          ? { assigneeId: body.assigneeId || null }
          : {}),
        ...(body.dueDate !== undefined
          ? { dueDate: body.dueDate ? new Date(body.dueDate) : null }
          : {}),
      },
    });

    return { data: doc(task, { dueDate: task.dueDate?.toISOString() ?? null }) };
  }

  @Delete(":taskId")
  async remove(@Req() req: Authed, @Param("taskId") taskId: string) {
    const existing = await this.prisma.task.findUniqueOrThrow({ where: { id: taskId } });
    const member = await getMember(this.prisma, existing.workspaceId, req.user.$id);
    if (!member) throw new UnauthorizedException("Unauthorized");
    await this.prisma.task.delete({ where: { id: taskId } });
    return { data: { $id: taskId } };
  }
}

/**
 * Treat dueDate query as a calendar-day filter.
 * The client sends the start of the selected local day as an ISO instant;
 * include every task whose dueDate falls in [start, start+24h).
 */
function dueDateDayRange(dueDate?: string): {
  dueDate?: { gte: Date; lt: Date };
} {
  if (!dueDate?.trim()) return {};
  const start = new Date(dueDate);
  if (Number.isNaN(start.getTime())) return {};
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { dueDate: { gte: start, lt: end } };
}
