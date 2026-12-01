import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UnauthorizedException,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { MemberRole } from "@prisma/client";
import { memoryStorage } from "multer";
import { AuthGuard } from "../auth/auth.guard";
import { buildAnalytics } from "../common/analytics";
import { getMember, getMemberIncludingDeleted, inviteCode } from "../common/members.util";
import { doc, list } from "../common/serialize";
import { PrismaService } from "../prisma/prisma.service";

type Authed = { user: { $id: string } };

@Controller("api/workspaces")
@UseGuards(AuthGuard)
export class WorkspacesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Req() req: Authed) {
    const memberships = await this.prisma.member.findMany({
      where: { userId: req.user.$id, deletedAt: null },
    });
    if (memberships.length === 0) {
      return { data: { documents: [], total: 0 } };
    }
    const rows = await this.prisma.workspace.findMany({
      where: { id: { in: memberships.map((m) => m.workspaceId) } },
      orderBy: { createdAt: "desc" },
    });
    return { data: list(rows) };
  }

  @Get(":workspaceId")
  async getOne(@Req() req: Authed, @Param("workspaceId") workspaceId: string) {
    const member = await getMember(this.prisma, workspaceId, req.user.$id);
    if (!member) throw new UnauthorizedException("Unauthorized");
    const workspace = await this.prisma.workspace.findUniqueOrThrow({ where: { id: workspaceId } });
    return { data: doc(workspace) };
  }

  @Get(":workspaceId/info")
  async info(@Param("workspaceId") workspaceId: string) {
    const workspace = await this.prisma.workspace.findUniqueOrThrow({ where: { id: workspaceId } });
    return {
      data: {
        $id: workspace.id,
        name: workspace.name,
        imageUrl: workspace.imageUrl,
      },
    };
  }

  @Post()
  @UseInterceptors(FileInterceptor("image", { storage: memoryStorage() }))
  async create(
    @Req() req: Authed,
    @Body() body: { name?: string },
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const name = body.name?.trim();
    if (!name) throw new UnauthorizedException("Name required");

    let imageUrl = "";
    if (file?.buffer) {
      imageUrl = `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
    }

    const workspace = await this.prisma.workspace.create({
      data: {
        name,
        userId: req.user.$id,
        imageUrl,
        inviteCode: inviteCode(),
        members: {
          create: {
            userId: req.user.$id,
            role: MemberRole.ADMIN,
          },
        },
      },
    });

    return { data: doc(workspace) };
  }

  @Patch(":workspaceId")
  @UseInterceptors(FileInterceptor("image", { storage: memoryStorage() }))
  async update(
    @Req() req: Authed,
    @Param("workspaceId") workspaceId: string,
    @Body() body: { name?: string },
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const member = await getMember(this.prisma, workspaceId, req.user.$id);
    if (!member || member.role !== MemberRole.ADMIN) {
      throw new UnauthorizedException("Unauthorized");
    }

    const data: { name?: string; imageUrl?: string } = {};
    if (body.name) data.name = body.name.trim();
    if (file?.buffer) {
      data.imageUrl = `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
    }

    const workspace = await this.prisma.workspace.update({
      where: { id: workspaceId },
      data,
    });
    return { data: doc(workspace) };
  }

  @Delete(":workspaceId")
  async remove(@Req() req: Authed, @Param("workspaceId") workspaceId: string) {
    const member = await getMember(this.prisma, workspaceId, req.user.$id);
    if (!member) {
      throw new UnauthorizedException("Unauthorized");
    }
    if (member.role !== MemberRole.ADMIN) {
      throw new UnauthorizedException("Only workspace admins can delete this workspace");
    }
    await this.prisma.workspace.delete({ where: { id: workspaceId } });
    return { data: { $id: workspaceId } };
  }

  @Post(":workspaceId/reset-invite-code")
  async resetInvite(@Req() req: Authed, @Param("workspaceId") workspaceId: string) {
    const member = await getMember(this.prisma, workspaceId, req.user.$id);
    if (!member || member.role !== MemberRole.ADMIN) {
      throw new UnauthorizedException("Unauthorized");
    }
    const workspace = await this.prisma.workspace.update({
      where: { id: workspaceId },
      data: { inviteCode: inviteCode() },
    });
    return { data: doc(workspace) };
  }

  @Post(":workspaceId/join")
  async join(
    @Req() req: Authed,
    @Param("workspaceId") workspaceId: string,
    @Body() body: { code?: string },
  ) {
    const workspace = await this.prisma.workspace.findUniqueOrThrow({ where: { id: workspaceId } });
    if (workspace.inviteCode !== body.code) {
      throw new UnauthorizedException("Invalid invite code");
    }

    const existing = await getMemberIncludingDeleted(this.prisma, workspaceId, req.user.$id);
    if (!existing) {
      await this.prisma.member.create({
        data: {
          workspaceId,
          userId: req.user.$id,
          role: MemberRole.MEMBER,
        },
      });
    } else if (existing.deletedAt) {
      if (existing.blockedFromRejoin) {
        throw new ForbiddenException(
          "You were removed from this workspace. Ask an admin to restore your access.",
        );
      }
      // Self-leave: may rejoin with a valid (usually rotated) invite link.
      await this.prisma.member.update({
        where: { id: existing.id },
        data: {
          deletedAt: null,
          blockedFromRejoin: false,
          role: MemberRole.MEMBER,
        },
      });
    }

    return { data: doc(workspace) };
  }

  @Get(":workspaceId/analytics")
  async analytics(@Req() req: Authed, @Param("workspaceId") workspaceId: string) {
    const member = await getMember(this.prisma, workspaceId, req.user.$id);
    if (!member) throw new UnauthorizedException("Unauthorized");
    const data = await buildAnalytics(this.prisma, {
      workspaceId,
      memberId: member.id,
    });
    return { data };
  }
}
