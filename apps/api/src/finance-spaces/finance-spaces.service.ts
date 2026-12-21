import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { FinanceSpaceType, SpaceRole } from "@prisma/client";
import { PrismaService } from "../database/prisma.service";

export interface CreateFinanceSpaceInput {
  name: string;
  type: FinanceSpaceType;
  defaultCurrency?: string;
}

@Injectable()
export class FinanceSpacesService {
  constructor(private readonly prisma: PrismaService) {}

  async createForUser(userId: string, input: CreateFinanceSpaceInput) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { id: true, isActive: true },
      });

      if (!user || !user.isActive) {
        throw new NotFoundException("Active user was not found.");
      }

      const space = await tx.financeSpace.create({
        data: {
          name: input.name.trim(),
          type: input.type,
          defaultCurrency: input.defaultCurrency ?? "COP",
          ownerId: user.id,
        },
      });

      await tx.spaceMember.create({
        data: {
          spaceId: space.id,
          userId: user.id,
          role: SpaceRole.OWNER,
        },
      });

      return space;
    });
  }

  async listForUser(userId: string) {
    return this.prisma.financeSpace.findMany({
      where: {
        members: {
          some: {
            userId,
            user: { isActive: true },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        type: true,
        defaultCurrency: true,
        createdAt: true,
        members: {
          where: { userId },
          select: { role: true },
          take: 1,
        },
      },
    });
  }

  async requireMembership(userId: string, spaceId: string) {
    const membership = await this.prisma.spaceMember.findUnique({
      where: { spaceId_userId: { spaceId, userId } },
      include: {
        user: { select: { isActive: true } },
        space: true,
      },
    });

    if (!membership || !membership.user.isActive) {
      throw new NotFoundException("Finance space was not found.");
    }

    return membership;
  }

  async requireManager(userId: string, spaceId: string) {
    const membership = await this.requireMembership(userId, spaceId);
    if (membership.role !== SpaceRole.OWNER && membership.role !== SpaceRole.ADMIN) {
      throw new ForbiddenException("You do not have permission to manage this space.");
    }
    return membership;
  }

  async changeMemberRole(
    actorUserId: string,
    spaceId: string,
    memberUserId: string,
    role: SpaceRole,
  ) {
    await this.requireManager(actorUserId, spaceId);

    if (role === SpaceRole.OWNER) {
      throw new ForbiddenException("Ownership transfer requires a dedicated workflow.");
    }

    const target = await this.prisma.spaceMember.findUnique({
      where: { spaceId_userId: { spaceId, userId: memberUserId } },
    });

    if (!target || target.role === SpaceRole.OWNER) {
      throw new NotFoundException("Member was not found or cannot be modified.");
    }

    return this.prisma.spaceMember.update({
      where: { id: target.id },
      data: { role },
      select: { id: true, userId: true, role: true, joinedAt: true },
    });
  }
}
