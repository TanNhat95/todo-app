import { PrismaService } from "../prisma/prisma.service";

export async function getMember(
  prisma: PrismaService,
  workspaceId: string,
  userId: string,
) {
  return prisma.member.findFirst({
    where: {
      workspaceId,
      userId,
      deletedAt: null,
    },
  });
}

/** Includes soft-deleted rows (invite rejoin / historical assignee). */
export async function getMemberIncludingDeleted(
  prisma: PrismaService,
  workspaceId: string,
  userId: string,
) {
  return prisma.member.findUnique({
    where: {
      workspaceId_userId: { workspaceId, userId },
    },
  });
}

export function inviteCode(length = 8) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < length; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}
