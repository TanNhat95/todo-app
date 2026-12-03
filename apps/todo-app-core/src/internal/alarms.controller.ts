import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { ServiceAuthGuard } from "../auth/service-auth.guard";
import { AlarmsService, IngestAlarmBody } from "./alarms.service";

@Controller("internal/alarms")
@UseGuards(ServiceAuthGuard)
export class AlarmsController {
  constructor(private readonly alarms: AlarmsService) {}

  /** Dashboard / worker: create or return existing task for an alarm (idempotent by alarmId). */
  @Post()
  ingest(@Body() body: IngestAlarmBody) {
    return this.alarms.ingest(body);
  }

  /** Clear tasks in workspaces mapped to mock siteIds (MOCK-SITE-A/B/C). */
  @Post("clear-mock")
  clearMock(@Body() body: { siteIds?: string[] }) {
    return this.alarms.clearMock(body.siteIds ?? []);
  }
}
