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
import { MemberRole, TaskStatus } from "@prisma/client";
import { AuthGuard } from "../auth/auth.guard";
import { getMember, inviteCode } from "../common/members.util";
import { doc } from "../common/serialize";
import { PrismaService } from "../prisma/prisma.service";

type Authed = { user: { $id: string } };

@Controller("api/members")
@UseGuards(AuthGuard)
export class MembersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(
    @Req() req: Authed,
    @Query("workspaceId") workspaceId: string,
    @Query("includeRemoved") includeRemoved?: string,
  ) {
    const member = await getMember(this.prisma, workspaceId, req.user.$id);
    if (!member) throw new UnauthorizedException("Unauthorized");

    const wantRemoved = includeRemoved === "true" || includeRemoved === "1";
    if (wantRemoved && member.role !== MemberRole.ADMIN) {
      throw new UnauthorizedException("Unauthorized");
    }

    const rows = await this.prisma.member.findMany({
      where: {
        workspaceId,
        ...(wantRemoved
          ? { deletedAt: { not: null }, blockedFromRejoin: true }
          : { deletedAt: null }),
      },
      include: { user: true },
      orderBy: { createdAt: "asc" },
    });

    const documents = rows.map((row) => ({
      $id: row.id,
      $createdAt: row.createdAt.toISOString(),
      $updatedAt: row.updatedAt.toISOString(),
      userId: row.userId,
      workspaceId: row.workspaceId,
      role: row.role,
      name: row.user.name || row.user.email,
      email: row.user.email,
      deletedAt: row.deletedAt?.toISOString() ?? null,
      blockedFromRejoin: row.blockedFromRejoin,
    }));

    return { data: { documents, total: documents.length } };
  }

  @Delete(":memberId")
  async remove(@Req() req: Authed, @Param("memberId") memberId: string) {
    const target = await this.prisma.member.findUniqueOrThrow({ where: { id: memberId } });
    const actor = await getMember(this.prisma, target.workspaceId, req.user.$id);
    if (!actor) throw new UnauthorizedException("Unauthorized");

    if (target.deletedAt) {
      return { data: { $id: memberId } };
    }

    const count = await this.prisma.member.count({
      where: { workspaceId: target.workspaceId, deletedAt: null },
    });
    if (count <= 1) {
      throw new UnauthorizedException("Cannot remove the last member");
    }

    if (actor.role !== MemberRole.ADMIN && actor.userId !== target.userId) {
      throw new UnauthorizedException("Unauthorized");
    }

    const isAdminKick =
      actor.role === MemberRole.ADMIN && actor.userId !== target.userId;

    // Open work: unassign. DONE history: keep original assignee (soft-deleted member).
    await this.prisma.task.updateMany({
      where: {
        workspaceId: target.workspaceId,
        assigneeId: memberId,
        status: { not: TaskStatus.DONE },
      },
      data: { assigneeId: null },
    });

    await this.prisma.member.update({
      where: { id: memberId },
      data: {
        deletedAt: new Date(),
        blockedFromRejoin: isAdminKick,
      },
    });

    // Invalidate shared invite link after any removal.
    await this.prisma.workspace.update({
      where: { id: target.workspaceId },
      data: { inviteCode: inviteCode() },
    });

    return { data: { $id: memberId, inviteReset: true, blockedFromRejoin: isAdminKick } };
  }

  @Post(":memberId/restore")
  async restore(@Req() req: Authed, @Param("memberId") memberId: string) {
    const target = await this.prisma.member.findUniqueOrThrow({ where: { id: memberId } });
    const actor = await getMember(this.prisma, target.workspaceId, req.user.$id);
    if (!actor || actor.role !== MemberRole.ADMIN) {
      throw new UnauthorizedException("Unauthorized");
    }
    if (!target.deletedAt) {
      return { data: doc(target) };
    }

    const updated = await this.prisma.member.update({
      where: { id: memberId },
      data: {
        deletedAt: null,
        blockedFromRejoin: false,
        role: MemberRole.MEMBER,
      },
    });
    return { data: doc(updated) };
  }

  @Patch(":memberId")
  async updateRole(
    @Req() req: Authed,
    @Param("memberId") memberId: string,
    @Body() body: { role?: MemberRole },
  ) {
    const target = await this.prisma.member.findUniqueOrThrow({ where: { id: memberId } });
    if (target.deletedAt) throw new UnauthorizedException("Unauthorized");
    const actor = await getMember(this.prisma, target.workspaceId, req.user.$id);
    if (!actor || actor.role !== MemberRole.ADMIN) {
      throw new UnauthorizedException("Unauthorized");
    }

    const updated = await this.prisma.member.update({
      where: { id: memberId },
      data: { role: body.role ?? target.role },
    });
    return { data: doc(updated) };
  }
}
