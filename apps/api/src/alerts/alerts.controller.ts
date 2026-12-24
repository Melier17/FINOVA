import { Controller, Get, Param, ParseUUIDPipe, Query, UseGuards } from "@nestjs/common";
import { AuthenticatedUser, CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { AlertsService } from "./alerts.service";

@Controller("spaces/:spaceId/alerts")
@UseGuards(JwtAuthGuard)
export class AlertsController {
  constructor(private readonly alerts: AlertsService) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Param("spaceId", new ParseUUIDPipe()) spaceId: string,
    @Query("currency") currency?: string,
  ) {
    return this.alerts.list(user.id, spaceId, currency);
  }
}
