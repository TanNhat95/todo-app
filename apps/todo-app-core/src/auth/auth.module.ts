import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthGuard } from "./auth.guard";
import { GoogleOAuthController } from "./google-oauth.controller";
import { OidcController } from "./oidc.controller";

@Module({
  controllers: [AuthController, GoogleOAuthController, OidcController],
  providers: [AuthGuard],
  exports: [AuthGuard],
})
export class AuthModule {}

