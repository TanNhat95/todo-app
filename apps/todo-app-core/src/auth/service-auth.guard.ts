import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Request } from "express";

/** Shared-secret auth for machine callers (Dashboard alarm ingest). */
@Injectable()
export class ServiceAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expected = process.env.INTERNAL_SERVICE_TOKEN?.trim();
    if (!expected) {
      throw new UnauthorizedException("Internal service auth is not configured");
    }

    const req = context.switchToHttp().getRequest<Request>();
    const headerToken =
      (req.headers["x-internal-token"] as string | undefined)?.trim() ||
      bearerToken(req.headers.authorization);

    if (!headerToken || headerToken !== expected) {
      throw new UnauthorizedException("Invalid service credentials");
    }
    return true;
  }
}

function bearerToken(authorization?: string): string | undefined {
  if (!authorization) return undefined;
  const [scheme, token] = authorization.split(/\s+/);
  if (!scheme || scheme.toLowerCase() !== "bearer" || !token) return undefined;
  return token.trim();
}
