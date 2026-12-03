import { MemberRole } from "@prisma/client";
import * as XLSX from "xlsx";
import { inviteCode } from "../common/members.util";
import { PrismaService } from "../prisma/prisma.service";

export const WORKSPACE_IMPORT_HEADERS = [
  "workspaceName",
  "siteId",
  "unitId",
  "memberEmails",
  "defaultAssigneeEmail",
  "slaDays",
] as const;

export type WorkspaceImportRow = {
  workspaceName: string;
  siteId: string;
  unitId?: string;
  memberEmails: string[];
  defaultAssigneeEmail?: string;
  /** Contract SLA days for alarm due dates (default 1). */
  slaDays?: number;
};

export function workspaceImportTemplateCsv(): string {
  const header = WORKSPACE_IMPORT_HEADERS.join(",");
  // Importer also adds the logged-in user as ADMIN. These emails are seeded by
  // scripts/seed-mock-alarm-users.mjs (password demo1234).
  const examples = [
    "Mock Site A (Todo test),MOCK-SITE-A,,ops.a@local.dev;tech.a@local.dev,ops.a@local.dev,1",
    "Mock Site B (Todo test),MOCK-SITE-B,,ops.b@local.dev;tech.b@local.dev,ops.b@local.dev,2",
    "Mock Site C (Todo test),MOCK-SITE-C,,ops.c@local.dev;tech.c@local.dev,ops.c@local.dev,3",
  ];
  return `${header}\n${examples.join("\n")}\n`;
}

/** Preferred Excel template — avoids CSV delimiter/encoding pitfalls in Excel. */
export function workspaceImportTemplateXlsx(): Buffer {
  const rows = [
    [...WORKSPACE_IMPORT_HEADERS],
    [
      "Mock Site A (Todo test)",
      "MOCK-SITE-A",
      "",
      "ops.a@local.dev;tech.a@local.dev",
      "ops.a@local.dev",
      1,
    ],
    [
      "Mock Site B (Todo test)",
      "MOCK-SITE-B",
      "",
      "ops.b@local.dev;tech.b@local.dev",
      "ops.b@local.dev",
      2,
    ],
    [
      "Mock Site C (Todo test)",
      "MOCK-SITE-C",
      "",
      "ops.c@local.dev;tech.c@local.dev",
      "ops.c@local.dev",
      3,
    ],
  ];
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "workspaces");
  return XLSX.write(book, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export function parseWorkspaceImportXlsx(buffer: Buffer): WorkspaceImportRow[] {
  const book = XLSX.read(buffer, { type: "buffer" });
  const sheetName = book.SheetNames[0];
  if (!sheetName) return [];
  const sheet = book.Sheets[sheetName];
  const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
    raw: false,
  });
  const rows: WorkspaceImportRow[] = [];
  for (const r of records) {
    const get = (key: string) => {
      const hit = Object.entries(r).find(
        ([k]) => k.trim().toLowerCase() === key.toLowerCase(),
      );
      return String(hit?.[1] ?? "").trim();
    };
    const workspaceName = get("workspaceName");
    const siteId = get("siteId");
    if (!workspaceName || !siteId) continue;
    const rawMembers = get("memberEmails");
    rows.push({
      workspaceName,
      siteId,
      unitId: get("unitId") || undefined,
      memberEmails: rawMembers
        ? rawMembers
            .split(/[;|,]/)
            .map((e) => e.trim().toLowerCase())
            .filter(Boolean)
        : [],
      defaultAssigneeEmail: get("defaultAssigneeEmail").toLowerCase() || undefined,
      slaDays: parseOptionalSlaDays(get("slaDays")),
    });
  }
  return rows;
}

/** Minimal CSV parse: supports quoted fields and `;` or `,` inside memberEmails when quoted. */
export function parseWorkspaceImportCsv(text: string): WorkspaceImportRow[] {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const headerCells = splitCsvLine(lines[0]).map((h) => h.trim());
  const idx = (name: string) =>
    headerCells.findIndex((h) => h.toLowerCase() === name.toLowerCase());

  const nameI = idx("workspaceName");
  const siteI = idx("siteId");
  const unitI = idx("unitId");
  const membersI = idx("memberEmails");
  const assigneeI = idx("defaultAssigneeEmail");
  const slaI = idx("slaDays");

  if (nameI < 0 || siteI < 0) {
    throw new Error("CSV must include workspaceName and siteId columns");
  }

  const rows: WorkspaceImportRow[] = [];
  for (const line of lines.slice(1)) {
    const cells = splitCsvLine(line);
    const workspaceName = (cells[nameI] ?? "").trim();
    const siteId = (cells[siteI] ?? "").trim();
    if (!workspaceName || !siteId) continue;

    const unitId = unitI >= 0 ? (cells[unitI] ?? "").trim() || undefined : undefined;
    const rawMembers = membersI >= 0 ? (cells[membersI] ?? "").trim() : "";
    const memberEmails = rawMembers
      ? rawMembers
          .split(/[;|]/)
          .map((e) => e.trim().toLowerCase())
          .filter(Boolean)
      : [];
    const defaultAssigneeEmail =
      assigneeI >= 0
        ? (cells[assigneeI] ?? "").trim().toLowerCase() || undefined
        : undefined;
    const slaDays =
      slaI >= 0 ? parseOptionalSlaDays((cells[slaI] ?? "").trim()) : undefined;

    rows.push({
      workspaceName,
      siteId,
      unitId,
      memberEmails,
      defaultAssigneeEmail,
      slaDays,
    });
  }
  return rows;
}

function parseOptionalSlaDays(raw: string): number | undefined {
  if (!raw?.trim()) return undefined;
  const n = Number(raw.trim());
  if (!Number.isFinite(n) || n <= 0 || !Number.isInteger(n)) return undefined;
  return n;
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export type ImportPreviewRow = {
  row: number;
  workspaceName: string;
  siteId: string;
  unitId?: string;
  memberEmails: string[];
  defaultAssigneeEmail?: string;
  slaDays?: number;
  status: "willCreate" | "alreadyExists" | "error";
  messages: string[];
  existingWorkspaceId?: string;
};

export type ImportPreview = {
  rows: ImportPreviewRow[];
  willCreate: number;
  alreadyExists: number;
  errors: number;
};

export type ImportResult = {
  created: number;
  skippedExisting: number;
  membersAdded: number;
  errors: Array<{ row: number; message: string }>;
  workspaces: Array<{ $id: string; name: string; siteId: string | null }>;
};

async function findExistingWorkspace(
  prisma: PrismaService,
  row: WorkspaceImportRow,
) {
  let workspace = await prisma.workspace.findUnique({
    where: { siteId: row.siteId },
  });
  if (!workspace && row.unitId) {
    workspace = await prisma.workspace.findUnique({
      where: { unitId: row.unitId },
    });
  }
  return workspace;
}

async function collectMissingUserEmails(
  prisma: PrismaService,
  row: WorkspaceImportRow,
): Promise<string[]> {
  const messages: string[] = [];
  for (const email of row.memberEmails) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      messages.push(`User not found: ${email} (create account first)`);
    }
  }
  if (row.defaultAssigneeEmail) {
    const assignee = await prisma.user.findUnique({
      where: { email: row.defaultAssigneeEmail },
    });
    if (!assignee) {
      messages.push(`defaultAssigneeEmail not found: ${row.defaultAssigneeEmail}`);
    }
  }
  return messages;
}

/** Dry-run: parse implications without writing. */
export async function previewWorkspaceImport(
  prisma: PrismaService,
  rows: WorkspaceImportRow[],
): Promise<ImportPreview> {
  const previewRows: ImportPreviewRow[] = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2;
    const existing = await findExistingWorkspace(prisma, row);
    const missingUsers = await collectMissingUserEmails(prisma, row);
    if (existing) {
      previewRows.push({
        row: rowNum,
        workspaceName: row.workspaceName,
        siteId: row.siteId,
        unitId: row.unitId,
        memberEmails: row.memberEmails,
        defaultAssigneeEmail: row.defaultAssigneeEmail,
        slaDays: row.slaDays,
        status: "alreadyExists",
        messages: [
          `Workspace already exists for siteId=${row.siteId} (${existing.name})`,
          ...missingUsers,
        ],
        existingWorkspaceId: existing.id,
      });
      continue;
    }
    if (missingUsers.length > 0) {
      previewRows.push({
        row: rowNum,
        workspaceName: row.workspaceName,
        siteId: row.siteId,
        unitId: row.unitId,
        memberEmails: row.memberEmails,
        defaultAssigneeEmail: row.defaultAssigneeEmail,
        slaDays: row.slaDays,
        status: "error",
        messages: missingUsers,
      });
      continue;
    }
    previewRows.push({
      row: rowNum,
      workspaceName: row.workspaceName,
      siteId: row.siteId,
      unitId: row.unitId,
      memberEmails: row.memberEmails,
      defaultAssigneeEmail: row.defaultAssigneeEmail,
      slaDays: row.slaDays,
      status: "willCreate",
      messages: [
        "Will create new workspace",
        `SLA: ${row.slaDays ?? 1} day(s)`,
      ],
    });
  }
  return {
    rows: previewRows,
    willCreate: previewRows.filter((r) => r.status === "willCreate").length,
    alreadyExists: previewRows.filter((r) => r.status === "alreadyExists").length,
    errors: previewRows.filter((r) => r.status === "error").length,
  };
}

/** Create-only import: skips rows whose siteId/unitId already map to a workspace. */
export async function importWorkspacesFromRows(
  prisma: PrismaService,
  actorUserId: string,
  rows: WorkspaceImportRow[],
): Promise<ImportResult> {
  const result: ImportResult = {
    created: 0,
    skippedExisting: 0,
    membersAdded: 0,
    errors: [],
    workspaces: [],
  };

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2; // header is line 1
    try {
      let workspace = await findExistingWorkspace(prisma, row);

      if (workspace) {
        result.skippedExisting += 1;
        result.errors.push({
          row: rowNum,
          message: `Skipped — workspace already exists for siteId=${row.siteId} (${workspace.name})`,
        });
        continue;
      }

      workspace = await prisma.workspace.create({
        data: {
          name: row.workspaceName,
          userId: actorUserId,
          imageUrl: "",
          inviteCode: inviteCode(),
          siteId: row.siteId,
          unitId: row.unitId ?? null,
          slaDays: row.slaDays ?? 1,
          members: {
            create: {
              userId: actorUserId,
              role: MemberRole.ADMIN,
            },
          },
          projects: {
            create: {
              name: "Alarms",
              imageUrl: "",
            },
          },
        },
      });
      result.created += 1;

      for (const email of row.memberEmails) {
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
          result.errors.push({
            row: rowNum,
            message: `User not found for email ${email} (create account first)`,
          });
          continue;
        }
        const existing = await prisma.member.findUnique({
          where: {
            workspaceId_userId: {
              workspaceId: workspace.id,
              userId: user.id,
            },
          },
        });
        if (!existing) {
          await prisma.member.create({
            data: {
              workspaceId: workspace.id,
              userId: user.id,
              role: MemberRole.MEMBER,
            },
          });
          result.membersAdded += 1;
        } else if (existing.deletedAt) {
          await prisma.member.update({
            where: { id: existing.id },
            data: {
              deletedAt: null,
              blockedFromRejoin: false,
            },
          });
          result.membersAdded += 1;
        }
      }

      if (row.defaultAssigneeEmail) {
        const assigneeUser = await prisma.user.findUnique({
          where: { email: row.defaultAssigneeEmail },
        });
        if (!assigneeUser) {
          result.errors.push({
            row: rowNum,
            message: `defaultAssigneeEmail not found: ${row.defaultAssigneeEmail}`,
          });
        } else {
          const member = await prisma.member.findFirst({
            where: {
              workspaceId: workspace.id,
              userId: assigneeUser.id,
              deletedAt: null,
            },
          });
          if (!member) {
            result.errors.push({
              row: rowNum,
              message: `defaultAssigneeEmail ${row.defaultAssigneeEmail} is not a member of ${row.workspaceName}`,
            });
          } else {
            workspace = await prisma.workspace.update({
              where: { id: workspace.id },
              data: { defaultAssigneeId: member.id },
            });
          }
        }
      }

      result.workspaces.push({
        $id: workspace.id,
        name: workspace.name,
        siteId: workspace.siteId,
      });
    } catch (err) {
      result.errors.push({
        row: rowNum,
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return result;
}
