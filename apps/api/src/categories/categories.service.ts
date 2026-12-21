import { ConflictException, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { FinanceSpacesService } from "../finance-spaces/finance-spaces.service";
import { PrismaService } from "../database/prisma.service";
import { CreateCategoryDto } from "./dto/create-category.dto";

@Injectable()
export class CategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly spaces: FinanceSpacesService,
  ) {}

  async create(userId: string, spaceId: string, input: CreateCategoryDto) {
    await this.spaces.requireMembership(userId, spaceId);
    try {
      return await this.prisma.category.create({
        data: {
          spaceId,
          name: input.name.trim(),
          type: input.type,
          color: input.color,
        },
        select: { id: true, spaceId: true, name: true, type: true, color: true, createdAt: true },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException("A category with this name and type already exists in this space.");
      }
      throw error;
    }
  }

  async list(userId: string, spaceId: string) {
    await this.spaces.requireMembership(userId, spaceId);
    return this.prisma.category.findMany({
      where: { spaceId, isArchived: false },
      orderBy: [{ type: "asc" }, { name: "asc" }],
      select: { id: true, name: true, type: true, color: true },
    });
  }
}
