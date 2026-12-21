import { Controller, Get, Param, ParseUUIDPipe, Query, UseGuards } from "@nestjs/common";
import { AuthenticatedUser, CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ReportRangeDto } from "./dto/report-range.dto";
import { ReportsService } from "./reports.service";

@Controller("spaces/:spaceId/reports")
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}
  @Get("summary")
  summary(@CurrentUser() user: AuthenticatedUser, @Param("spaceId", new ParseUUIDPipe()) spaceId: string, @Query() range: ReportRangeDto) {
    return this.reports.summary(user.id, spaceId, range);
  }
}
