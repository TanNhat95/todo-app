import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { MemberRole } from "@prisma/client";
import { Response } from "express";
import { memoryStorage } from "multer";
import { AuthGuard } from "../auth/auth.guard";
import { buildAnalytics } from "../common/analytics";
import { getMember, getMemberIncludingDeleted, inviteCode } from "../common/members.util";
import { doc, list } from "../common/serialize";
import { PrismaService } from "../prisma/prisma.service";
import {
  importWorkspacesFromRows,
  parseWorkspaceImportCsv,
  parseWorkspaceImportXlsx,
  previewWorkspaceImport,
  workspaceImportTemplateCsv,
  workspaceImportTemplateXlsx,
  type WorkspaceImportRow,
} from "./import.util";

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

  /** Static paths before :workspaceId — Excel preferred; CSV kept as fallback. */
  @Get("import/template")
  importTemplate(@Res() res: Response) {
    const xlsx = workspaceImportTemplateXlsx();
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="workspace-import-template.xlsx"',
    );
    res.send(xlsx);
  }

  @Get("import/template.csv")
  importTemplateCsv(@Res() res: Response) {
    const csv = workspaceImportTemplateCsv();
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="workspace-import-template.csv"',
    );
    res.send(csv);
  }

  @Post("import/preview")
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("file", { storage: memoryStorage() }))
  async previewImport(
    @UploadedFile() file?: Express.Multer.File,
    @Body() body?: { csv?: string },
  ) {
    const rows = this.parseImportUpload(file, body);
    const preview = await previewWorkspaceImport(this.prisma, rows);
    return { data: preview };
  }

  @Post("import")
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("file", { storage: memoryStorage() }))
  async importFile(
    @Req() req: Authed,
    @UploadedFile() file?: Express.Multer.File,
    @Body() body?: { csv?: string },
  ) {
    const rows = this.parseImportUpload(file, body);
    // Create-only: existing siteId/unitId rows are skipped with errors.
    const result = await importWorkspacesFromRows(
      this.prisma,
      req.user.$id,
      rows,
    );
    return { data: result };
  }

  private parseImportUpload(
    file?: Express.Multer.File,
    body?: { csv?: string },
  ): WorkspaceImportRow[] {
    const name = (file?.originalname || "").toLowerCase();
    const isXlsx =
      name.endsWith(".xlsx") ||
      name.endsWith(".xls") ||
      file?.mimetype?.includes("spreadsheet") ||
      file?.mimetype ===
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    let rows: WorkspaceImportRow[];
    try {
      if (file?.buffer && isXlsx) {
        rows = parseWorkspaceImportXlsx(file.buffer);
      } else {
        const text =
          file?.buffer?.toString("utf8") ||
          (typeof body?.csv === "string" ? body.csv : "");
        if (!text.trim()) {
          throw new BadRequestException("Excel (.xlsx) or CSV file required");
        }
        rows = parseWorkspaceImportCsv(text);
      }
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      throw new BadRequestException(
        err instanceof Error ? err.message : "Invalid import file",
      );
    }
    if (rows.length === 0) {
      throw new BadRequestException("No data rows in import file");
    }
    return rows;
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
    @Body()
    body: {
      name?: string;
      siteId?: string;
      unitId?: string;
      defaultAssigneeId?: string;
      slaDays?: string | number;
    },
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const name = body.name?.trim();
    if (!name) throw new UnauthorizedException("Name required");

    let imageUrl = "";
    if (file?.buffer) {
      imageUrl = `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
    }

    const siteId = body.siteId?.trim() || null;
    const unitId = body.unitId?.trim() || null;
    const slaDays = parseSlaDays(body.slaDays);

    const workspace = await this.prisma.workspace.create({
      data: {
        name,
        userId: req.user.$id,
        imageUrl,
        inviteCode: inviteCode(),
        siteId,
        unitId,
        ...(slaDays != null ? { slaDays } : {}),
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
    @Body()
    body: {
      name?: string;
      siteId?: string;
      unitId?: string;
      defaultAssigneeId?: string | null;
      slaDays?: string | number;
    },
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const member = await getMember(this.prisma, workspaceId, req.user.$id);
    if (!member || member.role !== MemberRole.ADMIN) {
      throw new UnauthorizedException("Unauthorized");
    }

    const data: {
      name?: string;
      imageUrl?: string;
      siteId?: string | null;
      unitId?: string | null;
      defaultAssigneeId?: string | null;
      slaDays?: number;
    } = {};
    if (body.name) data.name = body.name.trim();
    if (file?.buffer) {
      data.imageUrl = `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
    }
    if (body.siteId !== undefined) {
      data.siteId = body.siteId.trim() || null;
    }
    if (body.unitId !== undefined) {
      data.unitId = body.unitId.trim() || null;
    }
    if (body.slaDays !== undefined) {
      const slaDays = parseSlaDays(body.slaDays);
      if (slaDays == null) {
        throw new BadRequestException("slaDays must be a positive number");
      }
      data.slaDays = slaDays;
    }
    if (body.defaultAssigneeId !== undefined) {
      const raw =
        body.defaultAssigneeId === null ||
        body.defaultAssigneeId === "" ||
        body.defaultAssigneeId === "unassigned"
          ? null
          : body.defaultAssigneeId;
      if (raw) {
        const assignee = await this.prisma.member.findFirst({
          where: { id: raw, workspaceId, deletedAt: null },
        });
        if (!assignee) {
          throw new BadRequestException("defaultAssigneeId must be a workspace member");
        }
        data.defaultAssigneeId = assignee.id;
      } else {
        data.defaultAssigneeId = null;
      }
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

function parseSlaDays(raw: string | number | undefined | null): number | undefined {
  if (raw === undefined || raw === null || raw === "") return undefined;
  const n = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (!Number.isFinite(n) || n <= 0 || !Number.isInteger(n)) return undefined;
  return n;
}
