import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { Response } from "express";
import * as bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { PrismaService } from "../prisma/prisma.service";
import { AUTH_COOKIE, AuthGuard } from "./auth.guard";

const cookieOptions = {
  path: "/",
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === "true",
  sameSite: "lax" as const,
  maxAge: 60 * 60 * 24 * 30 * 1000,
};

@Controller("api/auth")
export class AuthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("current")
  @UseGuards(AuthGuard)
  current(@Req() req: { user: unknown }) {
    return { data: req.user };
  }

  @Post("login")
  @HttpCode(200)
  async login(
    @Body() body: { email?: string; password?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    const email = body.email?.trim().toLowerCase();
    const password = body.password ?? "";
    if (!email || !password) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user?.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException("Invalid credentials");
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
    return { success: true };
  }

  @Post("register")
  @HttpCode(200)
  async register(
    @Body() body: { name?: string; email?: string; password?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    const name = body.name?.trim() || "User";
    const email = body.email?.trim().toLowerCase();
    const password = body.password ?? "";
    if (!email || password.length < 8) {
      throw new UnauthorizedException("Invalid registration");
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await this.prisma.user.create({
      data: { name, email, passwordHash },
    });

    const token = randomBytes(32).toString("hex");
    await this.prisma.session.create({
      data: {
        token,
        userId: user.id,
        expiresAt: new Date(Date.now() + cookieOptions.maxAge),
      },
    });

    res.cookie(AUTH_COOKIE, token, cookieOptions);
    return { success: true };
  }

  @Post("logout")
  @HttpCode(200)
  @UseGuards(AuthGuard)
  async logout(
    @Req() req: { sessionToken?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    if (req.sessionToken) {
      await this.prisma.session.deleteMany({ where: { token: req.sessionToken } });
    }
    res.clearCookie(AUTH_COOKIE, { path: "/" });
    return { success: true };
  }
}
