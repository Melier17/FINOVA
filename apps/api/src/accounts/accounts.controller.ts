import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from "@nestjs/common";
import { AuthenticatedUser, CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CreateAccountDto } from "./dto/create-account.dto";
import { AccountsService } from "./accounts.service";

@Controller("spaces/:spaceId/accounts")
@UseGuards(JwtAuthGuard)
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param("spaceId", new ParseUUIDPipe()) spaceId: string,
    @Body() body: CreateAccountDto,
  ) {
    return this.accounts.create(user.id, spaceId, body);
  }

  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Param("spaceId", new ParseUUIDPipe()) spaceId: string) {
    return this.accounts.list(user.id, spaceId);
  }
}
