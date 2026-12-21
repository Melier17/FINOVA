import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from "@nestjs/common";
import { AuthenticatedUser, CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CategoriesService } from "./categories.service";
import { CreateCategoryDto } from "./dto/create-category.dto";

@Controller("spaces/:spaceId/categories")
@UseGuards(JwtAuthGuard)
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param("spaceId", new ParseUUIDPipe()) spaceId: string,
    @Body() body: CreateCategoryDto,
  ) {
    return this.categories.create(user.id, spaceId, body);
  }

  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Param("spaceId", new ParseUUIDPipe()) spaceId: string) {
    return this.categories.list(user.id, spaceId);
  }
}
