import {
  Controller,
  Get,
  Query,
  Res,
  ServiceUnavailableException,
} from "@nestjs/common";
import { MemberRole } from "@prisma/client";
import { Response } from "express";
import { randomBytes } from "crypto";
import { PrismaService } from "../prisma/prisma.service";
import { AUTH_COOKIE } from "./auth.guard";

const DEFAULT_WORKSPACE_ID = "ws-usdc-dc";

const cookieOptions = {
  path: "/",
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === "true",
  sameSite: "lax" as const,
  maxAge: 60 * 60 * 24 * 30 * 1000,
};

function googleConfigured() {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim() &&
      process.env.GOOGLE_CALLBACK_URL?.trim(),
  );
}

@Controller("api/auth/google")
export class GoogleOAuthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  start(@Res() res: Response) {
    if (!googleConfigured()) {
      throw new ServiceUnavailableException(
        "Google OAuth is not configured. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_CALLBACK_URL.",
      );
    }

    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      redirect_uri: process.env.GOOGLE_CALLBACK_URL!,
      response_type: "code",
      scope: "openid email profile",
      access_type: "online",
      prompt: "select_account",
    });

    return res.redirect(
      `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    );
  }

  @Get("callback")
  async callback(@Query("code") code: string | undefined, @Res() res: Response) {
    const fail =
      process.env.OAUTH_FAILURE_REDIRECT ||
      "http://localhost:3000/sign-in?oauth=failed";
    const ok =
      process.env.OAUTH_SUCCESS_REDIRECT || "http://localhost:3000";

    if (!googleConfigured() || !code) {
      return res.redirect(fail);
    }

    try {
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: process.env.GOOGLE_CLIENT_ID!,
          client_secret: process.env.GOOGLE_CLIENT_SECRET!,
          redirect_uri: process.env.GOOGLE_CALLBACK_URL!,
          grant_type: "authorization_code",
        }),
      });
      if (!tokenRes.ok) {
        return res.redirect(fail);
      }
      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      if (!tokenJson.access_token) {
        return res.redirect(fail);
      }

      const profileRes = await fetch(
        "https://www.googleapis.com/oauth2/v2/userinfo",
        { headers: { Authorization: `Bearer ${tokenJson.access_token}` } },
      );
      if (!profileRes.ok) {
        return res.redirect(fail);
      }
      const profile = (await profileRes.json()) as {
        id?: string;
        email?: string;
        name?: string;
      };
      if (!profile.email || !profile.id) {
        return res.redirect(fail);
      }

      const email = profile.email.trim().toLowerCase();
      let user = await this.prisma.user.findFirst({
        where: {
          OR: [{ googleId: profile.id }, { email }],
        },
      });

      if (!user) {
        user = await this.prisma.user.create({
          data: {
            email,
            name: profile.name?.trim() || email,
            googleId: profile.id,
          },
        });
      } else if (!user.googleId) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: { googleId: profile.id },
        });
      }

      const defaultWorkspace = await this.prisma.workspace.findUnique({
        where: { id: DEFAULT_WORKSPACE_ID },
      });
      if (defaultWorkspace) {
        await this.prisma.member.upsert({
          where: {
            workspaceId_userId: {
              workspaceId: DEFAULT_WORKSPACE_ID,
              userId: user.id,
            },
          },
          create: {
            workspaceId: DEFAULT_WORKSPACE_ID,
            userId: user.id,
            role: MemberRole.MEMBER,
          },
          update: {},
        });
      }

      const token = randomBytes(32).toString("hex");
      await this.prisma.session.create({
        data: {
          token,
          userId: user.id,
          expiresAt: new Date(Date.now() + cookieOptions.maxAge),
        },
      });

      res.cookie(AUTH_COOKIE, token, cookieOptions);
      return res.redirect(ok);
    } catch {
      return res.redirect(fail);
    }
  }
}
