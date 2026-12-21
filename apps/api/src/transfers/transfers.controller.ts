import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from "@nestjs/common";
import { AuthenticatedUser, CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CreateTransferDto } from "./dto/create-transfer.dto";
import { TransfersService } from "./transfers.service";

@Controller("spaces/:spaceId/transfers")
@UseGuards(JwtAuthGuard)
export class TransfersController {
  constructor(private readonly transfers: TransfersService) {}
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Param("spaceId", new ParseUUIDPipe()) spaceId: string, @Body() body: CreateTransferDto) {
    return this.transfers.create(user.id, spaceId, body);
  }
  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Param("spaceId", new ParseUUIDPipe()) spaceId: string) {
    return this.transfers.list(user.id, spaceId);
  }
}
