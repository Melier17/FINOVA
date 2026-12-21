import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { AuthenticatedUser, CurrentUser } from "../auth/current-user.decorator";
import { AuthModule } from "../auth/auth.module";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CreateFinanceSpaceDto } from "./dto/create-finance-space.dto";
import { FinanceSpacesService } from "./finance-spaces.service";

@Controller("spaces")
@UseGuards(JwtAuthGuard)
export class FinanceSpacesController {
  constructor(private readonly spaces: FinanceSpacesService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.spaces.listForUser(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateFinanceSpaceDto,
  ) {
    return this.spaces.createForUser(user.id, body);
  }
}
