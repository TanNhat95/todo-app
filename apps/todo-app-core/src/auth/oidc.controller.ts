import {
  Controller,
  Get,
  Query,
  Req,
  Res,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { createHash, randomBytes } from "crypto";
import { Request, Response } from "express";
import { PrismaService } from "../prisma/prisma.service";
import { AUTH_COOKIE } from "./auth.guard";
import {
  TODO_SSO_SUPPRESS_COOKIE,
  isSilentPrompt,
  keycloakLogoutUrl,
  safeKeycloakLogoutContinue,
  safeNextPath,
  shouldBlockSilentSso,
} from "./oidc-safety";

const cookieOptions = {
  path: "/",
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === "true",
  sameSite: "lax" as const,
  maxAge: 60 * 60 * 24 * 30 * 1000,
};

const PKCE_COOKIE = "todo-oidc-pkce";
/** After local logout, block silent SSO until explicit Login click. */
const SUPPRESS_COOKIE = TODO_SSO_SUPPRESS_COOKIE;

const suppressCookieOptions = {
  path: "/",
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === "true",
  sameSite: "lax" as const,
  maxAge: 60 * 60 * 24 * 30 * 1000,
};

function oidcConfigured() {
  return Boolean(
    process.env.OIDC_ISSUER?.trim() &&
      process.env.OIDC_CLIENT_ID?.trim() &&
      process.env.OIDC_CLIENT_SECRET?.trim() &&
      process.env.OIDC_REDIRECT_URI?.trim(),
  );
}

function issuerBase() {
  return process.env.OIDC_ISSUER!.replace(/\/$/, "");
}

function encodeState(payload: Record<string, string>) {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodeState(state?: string): Record<string, string> | null {
  if (!state) return null;
  try {
    return JSON.parse(Buffer.from(state, "base64url").toString("utf8")) as Record<
      string,
      string
    >;
  } catch {
    return null;
  }
}

function base64url(buf: Buffer) {
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function pkceChallenge(verifier: string) {
  return base64url(createHash("sha256").update(verifier).digest());
}

@Controller("api/auth/oidc")
export class OidcController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  start(
    @Req() req: Request,
    @Query("next") next: string | undefined,
    @Query("hint") hint: string | undefined,
    @Query("prompt") prompt: string | undefined,
    @Res() res: Response,
  ) {
    if (!oidcConfigured()) {
      throw new ServiceUnavailableException(
        "OIDC is not configured. Set OIDC_ISSUER, OIDC_CLIENT_ID, OIDC_CLIENT_SECRET, OIDC_REDIRECT_URI.",
      );
    }

    const appBase = (process.env.OAUTH_SUCCESS_REDIRECT || "http://localhost:3000").replace(
      /\/$/,
      "",
    );
    const silent = isSilentPrompt(prompt);

    // Local logout sets suppress cookie — do not bounce user back in via silent SSO.
    if (shouldBlockSilentSso(prompt, req.cookies?.[SUPPRESS_COOKIE])) {
      return res.redirect(`${appBase}/sign-in?sso=0`);
    }

    // Explicit login click clears suppress so future silent SSO works again.
    if (!silent) {
      res.clearCookie(SUPPRESS_COOKIE, { path: "/" });
    }

    const verifier = base64url(randomBytes(32));
    const state = encodeState({
      next: safeNextPath(next) ?? "",
      n: randomBytes(8).toString("hex"),
      ...(silent ? { silent: "1" } : {}),
    });

    res.cookie(PKCE_COOKIE, verifier, {
      path: "/",
      httpOnly: true,
      secure: process.env.COOKIE_SECURE === "true",
      sameSite: "lax",
      maxAge: 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: process.env.OIDC_CLIENT_ID!,
      redirect_uri: process.env.OIDC_REDIRECT_URI!,
      response_type: "code",
      scope: "openid email profile",
      state,
      code_challenge: pkceChallenge(verifier),
      code_challenge_method: "S256",
    });
    if (hint?.trim()) {
      params.set("kc_idp_hint", hint.trim());
    }
    if (silent) {
      params.set("prompt", "none");
    }

    return res.redirect(`${issuerBase()}/protocol/openid-connect/auth?${params}`);
  }

  @Get("callback")
  async callback(
    @Req() req: Request,
    @Query("code") code: string | undefined,
    @Query("state") state: string | undefined,
    @Query("error") error: string | undefined,
    @Res() res: Response,
  ) {
    const fail =
      process.env.OAUTH_FAILURE_REDIRECT ||
      "http://localhost:3000/sign-in?oauth=failed";
    const okBase = process.env.OAUTH_SUCCESS_REDIRECT || "http://localhost:3000";
    const parsed = decodeState(state);
    const silentFail = `${okBase.replace(/\/$/, "")}/sign-in?sso=0`;

    if (error || !code || !oidcConfigured()) {
      if (
        parsed?.silent === "1" ||
        error === "login_required" ||
        error === "interaction_required" ||
        error === "consent_required"
      ) {
        return res.redirect(silentFail);
      }
      return res.redirect(fail);
    }

    const nextPath = safeNextPath(parsed?.next ?? null);
    const ok = nextPath ? new URL(nextPath, okBase).toString() : okBase;

    const verifier = req.cookies?.[PKCE_COOKIE] as string | undefined;
    res.clearCookie(PKCE_COOKIE, { path: "/" });
    if (!verifier) {
      return res.redirect(fail);
    }

    const tokenRes = await fetch(`${issuerBase()}/protocol/openid-connect/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: process.env.OIDC_REDIRECT_URI!,
        client_id: process.env.OIDC_CLIENT_ID!,
        client_secret: process.env.OIDC_CLIENT_SECRET!,
        code_verifier: verifier,
      }),
    });

    if (!tokenRes.ok) {
      return res.redirect(fail);
    }

    const tokens = (await tokenRes.json()) as {
      access_token?: string;
      id_token?: string;
    };
    if (!tokens.access_token) {
      return res.redirect(fail);
    }

    const userInfoRes = await fetch(`${issuerBase()}/protocol/openid-connect/userinfo`, {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!userInfoRes.ok) {
      return res.redirect(fail);
    }

    const profile = (await userInfoRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      preferred_username?: string;
    };

    const sub = profile.sub?.trim();
    const email = profile.email?.trim().toLowerCase();
    if (!sub || !email) {
      return res.redirect(fail);
    }

    const name =
      profile.name?.trim() ||
      profile.preferred_username?.trim() ||
      email.split("@")[0];

    let user =
      (await this.prisma.user.findUnique({ where: { authUserId: sub } })) ??
      (await this.prisma.user.findUnique({ where: { email } }));

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          name,
          authUserId: sub,
        },
      });
    } else {
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          authUserId: user.authUserId ?? sub,
          name: user.name || name,
        },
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

    res.clearCookie(SUPPRESS_COOKIE, { path: "/" });
    res.cookie(AUTH_COOKIE, token, cookieOptions);
    return res.redirect(ok);
  }

  /** Local logout — clear Todo only; keep Keycloak so Dashboard SSO stays. */
  @Get("logout")
  async logout(@Req() req: Request, @Res() res: Response) {
    await this.clearLocalSession(req, res);
    res.cookie(SUPPRESS_COOKIE, "1", suppressCookieOptions);
    const appBase = (process.env.OAUTH_SUCCESS_REDIRECT || "http://localhost:3000").replace(
      /\/$/,
      "",
    );
    return res.redirect(`${appBase}/sign-in?sso=0`);
  }

  /** Global logout — clear Todo, peer app session, then Keycloak SSO. */
  @Get("logout/everywhere")
  async logoutEverywhere(@Req() req: Request, @Res() res: Response) {
    await this.clearLocalSession(req, res);
    res.clearCookie(SUPPRESS_COOKIE, { path: "/" });

    const appBase = (process.env.OAUTH_SUCCESS_REDIRECT || "http://localhost:3000").replace(
      /\/$/,
      "",
    );
    const postLogout = `${appBase}/sign-in?sso=0`;

    if (!oidcConfigured()) {
      res.cookie(SUPPRESS_COOKIE, "1", suppressCookieOptions);
      return res.redirect(postLogout);
    }

    const kcLogout = keycloakLogoutUrl({
      issuer: process.env.OIDC_ISSUER!,
      clientId: process.env.OIDC_CLIENT_ID!,
      postLogoutRedirectUri: postLogout,
    });

    const peer = process.env.OIDC_PEER_LOGOUT_URL?.trim();
    if (peer) {
      const url = new URL(peer);
      url.searchParams.set("continue", kcLogout);
      return res.redirect(url.toString());
    }

    return res.redirect(kcLogout);
  }

  /**
   * Called by the peer app during logout-everywhere (top-level redirect).
   * Clears this app's cookie, then continues to Keycloak end-session.
   */
  @Get("peer-logout")
  async peerLogout(
    @Req() req: Request,
    @Query("continue") cont: string | undefined,
    @Res() res: Response,
  ) {
    await this.clearLocalSession(req, res);
    res.clearCookie(SUPPRESS_COOKIE, { path: "/" });

    const appBase = (process.env.OAUTH_SUCCESS_REDIRECT || "http://localhost:3000").replace(
      /\/$/,
      "",
    );
    const fallback = `${appBase}/sign-in?sso=0`;
    const next =
      (oidcConfigured()
        ? safeKeycloakLogoutContinue(cont, process.env.OIDC_ISSUER!)
        : null) ?? fallback;
    return res.redirect(next);
  }

  private async clearLocalSession(req: Request, res: Response) {
    const token = req.cookies?.[AUTH_COOKIE] as string | undefined;
    if (token) {
      await this.prisma.session.deleteMany({ where: { token } }).catch(() => undefined);
    }
    res.clearCookie(AUTH_COOKIE, { path: "/" });
  }
}
