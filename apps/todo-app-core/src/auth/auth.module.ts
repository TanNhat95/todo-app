import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthGuard } from "./auth.guard";
import { GoogleOAuthController } from "./google-oauth.controller";

@Module({
  controllers: [AuthController, GoogleOAuthController],
  providers: [AuthGuard],
  exports: [AuthGuard],
})
export class AuthModule {}

