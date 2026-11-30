import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Request } from "express";
import { PrismaService } from "../prisma/prisma.service";

export const AUTH_COOKIE = "todo-session";

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request & { user?: unknown; sessionToken?: string }>();
    const token = req.cookies?.[AUTH_COOKIE] as string | undefined;
    if (!token) {
      throw new UnauthorizedException("Unauthorized");
    }

    const session = await this.prisma.session.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!session || session.expiresAt < new Date()) {
      throw new UnauthorizedException("Unauthorized");
    }

    req.user = {
      $id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      prefs: {},
    };
    req.sessionToken = token;
    return true;
  }
}
