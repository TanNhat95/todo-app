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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import { MemberRole } from "@prisma/client";
import { AuthGuard } from "../auth/auth.guard";
import { buildAnalytics } from "../common/analytics";
import { getMember } from "../common/members.util";
import { doc, list } from "../common/serialize";
import { PrismaService } from "../prisma/prisma.service";

type Authed = { user: { $id: string } };

@Controller("api/projects")
@UseGuards(AuthGuard)
export class ProjectsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Req() req: Authed, @Query("workspaceId") workspaceId?: string) {
    if (!workspaceId?.trim()) {
      return { data: { documents: [], total: 0 } };
    }
    const member = await getMember(this.prisma, workspaceId, req.user.$id);
    if (!member) throw new UnauthorizedException("Unauthorized");
    const rows = await this.prisma.project.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
    });
    return { data: list(rows) };
  }

  @Get(":projectId")
  async getOne(@Req() req: Authed, @Param("projectId") projectId: string) {
    const project = await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });
    const member = await getMember(this.prisma, project.workspaceId, req.user.$id);
    if (!member) throw new UnauthorizedException("Unauthorized");
    return { data: doc(project) };
  }

  @Post()
  @UseInterceptors(FileInterceptor("image", { storage: memoryStorage() }))
  async create(
    @Req() req: Authed,
    @Body() body: { name?: string; workspaceId?: string },
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const workspaceId = body.workspaceId ?? "";
    const member = await getMember(this.prisma, workspaceId, req.user.$id);
    if (!member) throw new UnauthorizedException("Unauthorized");

    let imageUrl = "";
    if (file?.buffer) {
      imageUrl = `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
    }

    const project = await this.prisma.project.create({
      data: {
        name: body.name?.trim() || "Untitled",
        workspaceId,
        imageUrl,
      },
    });
    return { data: doc(project) };
  }

  @Patch(":projectId")
  @UseInterceptors(FileInterceptor("image", { storage: memoryStorage() }))
  async update(
    @Req() req: Authed,
    @Param("projectId") projectId: string,
    @Body() body: { name?: string },
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const existing = await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });
    const member = await getMember(this.prisma, existing.workspaceId, req.user.$id);
    if (!member || member.role !== MemberRole.ADMIN) {
      throw new UnauthorizedException("Only workspace admins can update projects");
    }

    const data: { name?: string; imageUrl?: string } = {};
    if (body.name) data.name = body.name.trim();
    if (file?.buffer) {
      data.imageUrl = `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
    }

    const project = await this.prisma.project.update({ where: { id: projectId }, data });
    return { data: doc(project) };
  }

  @Delete(":projectId")
  async remove(@Req() req: Authed, @Param("projectId") projectId: string) {
    const existing = await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });
    const member = await getMember(this.prisma, existing.workspaceId, req.user.$id);
    if (!member || member.role !== MemberRole.ADMIN) {
      throw new UnauthorizedException("Only workspace admins can delete projects");
    }
    await this.prisma.project.delete({ where: { id: projectId } });
    return { data: { $id: projectId } };
  }

  @Get(":projectId/analytics")
  async analytics(@Req() req: Authed, @Param("projectId") projectId: string) {
    const project = await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });
    const member = await getMember(this.prisma, project.workspaceId, req.user.$id);
    if (!member) throw new UnauthorizedException("Unauthorized");
    const data = await buildAnalytics(this.prisma, {
      workspaceId: project.workspaceId,
      projectId,
      memberId: member.id,
    });
    return { data };
  }
}
