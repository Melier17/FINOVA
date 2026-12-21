import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from "@nestjs/common";
import { AuthenticatedUser, CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CreateBudgetDto } from "./dto/create-budget.dto";
import { BudgetsService } from "./budgets.service";

@Controller("spaces/:spaceId/budgets")
@UseGuards(JwtAuthGuard)
export class BudgetsController {
  constructor(private readonly budgets: BudgetsService) {}
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Param("spaceId", new ParseUUIDPipe()) spaceId: string, @Body() body: CreateBudgetDto) {
    return this.budgets.create(user.id, spaceId, body);
  }
  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Param("spaceId", new ParseUUIDPipe()) spaceId: string) {
    return this.budgets.list(user.id, spaceId);
  }
}
