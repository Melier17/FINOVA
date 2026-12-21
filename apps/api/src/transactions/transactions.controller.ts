import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from "@nestjs/common";
import { AuthenticatedUser, CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CreateTransactionDto } from "./dto/create-transaction.dto";
import { TransactionsService } from "./transactions.service";

@Controller("spaces/:spaceId/accounts/:accountId/transactions")
@UseGuards(JwtAuthGuard)
export class TransactionsController {
  constructor(private readonly transactions: TransactionsService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param("spaceId", new ParseUUIDPipe()) spaceId: string,
    @Param("accountId", new ParseUUIDPipe()) accountId: string,
    @Body() body: CreateTransactionDto,
  ) {
    return this.transactions.create(user.id, spaceId, accountId, body);
  }

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Param("spaceId", new ParseUUIDPipe()) spaceId: string,
    @Param("accountId", new ParseUUIDPipe()) accountId: string,
  ) {
    return this.transactions.list(user.id, spaceId, accountId);
  }
}
