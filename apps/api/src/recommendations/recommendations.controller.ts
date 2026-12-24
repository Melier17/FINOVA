import { Controller, Get, Param, ParseUUIDPipe, Query, UseGuards } from "@nestjs/common";
import { AuthenticatedUser, CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RecommendationsService } from "./recommendations.service";

@Controller("spaces/:spaceId/recommendations")
@UseGuards(JwtAuthGuard)
export class RecommendationsController {
  constructor(private readonly recommendations: RecommendationsService) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Param("spaceId", new ParseUUIDPipe()) spaceId: string,
    @Query("currency") currency?: string,
  ) {
    return this.recommendations.list(user.id, spaceId, currency);
  }
}
