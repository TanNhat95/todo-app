import { Controller, Get, UseGuards } from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { ALARM_RULES } from "./alarm-rules";

@Controller("api/alarm-rules")
@UseGuards(AuthGuard)
export class CatalogController {
  @Get()
  list() {
    return {
      data: {
        documents: ALARM_RULES.map((r) => ({ ...r })),
        total: ALARM_RULES.length,
      },
    };
  }
}
