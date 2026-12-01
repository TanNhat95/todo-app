import {
  Controller,
  Get,
  Query,
  Res,
  ServiceUnavailableException,
} from "@nestjs/common";
import { Response } from "express";
import { randomBytes } from "crypto";
import { PrismaService } from "../prisma/prisma.service";
import { AUTH_COOKIE } from "./auth.guard";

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

function safeNextPath(value?: string | null): string | null {
  if (!value) return null;
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return null;
  }
  if (!decoded.startsWith("/") || decoded.startsWith("//") || decoded.includes("://")) {
    return null;
  }
  return decoded;
}

function encodeOAuthState(next: string | null) {
  const payload = JSON.stringify({ next, n: randomBytes(8).toString("hex") });
  return Buffer.from(payload, "utf8").toString("base64url");
}

function decodeOAuthState(state?: string): string | null {
  if (!state) return null;
  try {
    const json = Buffer.from(state, "base64url").toString("utf8");
    const parsed = JSON.parse(json) as { next?: string };
    return safeNextPath(parsed.next ?? null);
  } catch {
    return null;
  }
}

@Controller("api/auth/google")
export class GoogleOAuthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  start(@Query("next") next: string | undefined, @Res() res: Response) {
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
      state: encodeOAuthState(safeNextPath(next)),
    });

    return res.redirect(
      `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    );
  }

  @Get("callback")
  async callback(
    @Query("code") code: string | undefined,
    @Query("state") state: string | undefined,
    @Res() res: Response,
  ) {
    const fail =
      process.env.OAUTH_FAILURE_REDIRECT ||
      "http://localhost:3000/sign-in?oauth=failed";
    const okBase =
      process.env.OAUTH_SUCCESS_REDIRECT || "http://localhost:3000";
    const nextPath = decodeOAuthState(state);
    const ok = nextPath
      ? new URL(nextPath, okBase).toString()
      : okBase;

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

      // Do not auto-join any workspace — membership comes from invite / create.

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
