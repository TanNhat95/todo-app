import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { TaskStatus } from "@prisma/client";
import { getAlarmRule } from "../catalog/alarm-rules";
import { doc } from "../common/serialize";
import { PrismaService } from "../prisma/prisma.service";

const ALARMS_PROJECT_NAME = "Alarms";
const CREATED_BY = "service:dashboard-alarms";

export type IngestAlarmBody = {
  alarmId?: string;
  siteId?: string;
  unitId?: string;
  ruleKey?: string;
  title?: string;
  label?: string;
  severity?: string;
  link?: string;
  /** Alarm start time (ISO). Due date = startedAt + workspace.slaDays. */
  startedAt?: string;
  /**
   * Ignored when workspace.slaDays is set (always preferred).
   * Kept for backward compatibility only.
   */
  slaDays?: number;
  /** Ignored — workspace.slaDays wins. Kept for backward compatibility. */
  slaHours?: number;
};

@Injectable()
export class AlarmsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Dev helper: delete tasks for mock Dashboard site workspaces. */
  async clearMock(siteIds: string[]) {
    const ids = [...new Set(siteIds.map((s) => s.trim()).filter(Boolean))];
    if (ids.length === 0) {
      throw new BadRequestException("siteIds required");
    }
    const workspaces = await this.prisma.workspace.findMany({
      where: { siteId: { in: ids } },
      select: { id: true, siteId: true },
    });
    if (workspaces.length === 0) {
      return { deleted: 0, workspaces: [] as string[] };
    }
    const result = await this.prisma.task.deleteMany({
      where: { workspaceId: { in: workspaces.map((w) => w.id) } },
    });
    return {
      deleted: result.count,
      workspaces: workspaces.map((w) => w.siteId).filter(Boolean) as string[],
    };
  }

  async ingest(body: IngestAlarmBody) {
    const alarmId = body.alarmId?.trim();
    if (!alarmId) {
      throw new BadRequestException("alarmId is required");
    }

    const existing = await this.prisma.task.findUnique({ where: { alarmId } });
    if (existing) {
      return {
        data: doc(existing, {
          dueDate: existing.dueDate?.toISOString() ?? null,
        }),
        created: false,
      };
    }

    const siteId = body.siteId?.trim() || undefined;
    const unitId = body.unitId?.trim() || undefined;
    if (!siteId && !unitId) {
      throw new BadRequestException("siteId or unitId is required");
    }

    const workspace = await this.resolveWorkspace(siteId, unitId);
    if (!workspace) {
      throw new NotFoundException(
        `No workspace mapped for siteId=${siteId ?? ""} unitId=${unitId ?? ""}`,
      );
    }

    const project = await this.ensureAlarmsProject(workspace.id);
    const assigneeId = await this.resolveDefaultAssignee(
      workspace.id,
      workspace.defaultAssigneeId,
    );

    const ruleKey = body.ruleKey?.trim() || undefined;
    const rule = ruleKey ? getAlarmRule(ruleKey) : undefined;
    const title =
      body.title?.trim() ||
      body.label?.trim() ||
      rule?.label ||
      ruleKey ||
      "Alarm";

    const startedAt = parseStartedAt(body.startedAt);
    // Workspace contract SLA always wins over Dashboard/payload.
    const slaDays = resolveWorkspaceSlaDays(workspace.slaDays);
    const dueDate = computeDueDate(startedAt, slaDays);

    const descriptionParts = [
      ruleKey ? `ruleKey: ${ruleKey}` : null,
      siteId ? `siteId: ${siteId}` : null,
      unitId ? `unitId: ${unitId}` : null,
      body.link?.trim() ? `link: ${body.link.trim()}` : null,
      `alarmId: ${alarmId}`,
      startedAt ? `startedAt: ${startedAt.toISOString()}` : null,
      dueDate
        ? `dueDate: ${dueDate.toISOString()} (workspace SLA ${slaDays}d)`
        : null,
    ].filter(Boolean);

    const top = await this.prisma.task.findFirst({
      where: { workspaceId: workspace.id, status: TaskStatus.TODO },
      orderBy: { position: "asc" },
    });
    const position = top ? top.position + 1000 : 1000;

    const task = await this.prisma.task.create({
      data: {
        name: title,
        status: TaskStatus.TODO,
        workspaceId: workspace.id,
        projectId: project.id,
        assigneeId,
        description: descriptionParts.join("\n"),
        dueDate,
        position,
        alarmId,
        ruleKey: ruleKey ?? null,
        severity: body.severity?.trim() || null,
        alarmLink: body.link?.trim() || null,
        createdBy: CREATED_BY,
      },
    });

    return {
      data: doc(task, { dueDate: task.dueDate?.toISOString() ?? null }),
      created: true,
    };
  }

  private async resolveWorkspace(siteId?: string, unitId?: string) {
    if (siteId) {
      const bySite = await this.prisma.workspace.findUnique({
        where: { siteId },
      });
      if (bySite) return bySite;
    }
    if (unitId) {
      return this.prisma.workspace.findUnique({ where: { unitId } });
    }
    return null;
  }

  private async ensureAlarmsProject(workspaceId: string) {
    const existing = await this.prisma.project.findFirst({
      where: { workspaceId, name: ALARMS_PROJECT_NAME },
    });
    if (existing) return existing;
    return this.prisma.project.create({
      data: { name: ALARMS_PROJECT_NAME, workspaceId, imageUrl: "" },
    });
  }

  private async resolveDefaultAssignee(
    workspaceId: string,
    defaultAssigneeId: string | null,
  ): Promise<string | null> {
    if (!defaultAssigneeId) return null;
    const member = await this.prisma.member.findFirst({
      where: {
        id: defaultAssigneeId,
        workspaceId,
        deletedAt: null,
      },
    });
    return member?.id ?? null;
  }
}

/** Reject epoch/invalid so we never store 1970-01-01 as a real due date. */
function parseStartedAt(raw?: string): Date {
  if (!raw?.trim()) return new Date();
  const d = new Date(raw);
  if (Number.isNaN(d.getTime()) || d.getTime() <= 0) {
    return new Date();
  }
  return d;
}

/** Todo workspace.slaDays is the contract source of truth (default 1). */
function resolveWorkspaceSlaDays(workspaceSlaDays: number): number {
  if (workspaceSlaDays > 0 && Number.isFinite(workspaceSlaDays)) {
    return workspaceSlaDays;
  }
  return 1;
}

function computeDueDate(startedAt: Date, slaDays: number): Date {
  const due = new Date(startedAt.getTime());
  const days = slaDays > 0 && Number.isFinite(slaDays) ? slaDays : 1;
  due.setTime(due.getTime() + days * 24 * 60 * 60 * 1000);
  return due;
}
