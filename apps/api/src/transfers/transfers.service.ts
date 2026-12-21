import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { FinanceSpacesService } from "../finance-spaces/finance-spaces.service";
import { PrismaService } from "../database/prisma.service";
import { CreateTransferDto } from "./dto/create-transfer.dto";

@Injectable()
export class TransfersService {
  constructor(private readonly prisma: PrismaService, private readonly spaces: FinanceSpacesService) {}

  async create(userId: string, spaceId: string, input: CreateTransferDto) {
    await this.spaces.requireMembership(userId, spaceId);
    if (input.fromAccountId === input.toAccountId) throw new BadRequestException("Source and destination accounts must be different.");
    const [source, destination] = await Promise.all([
      this.prisma.account.findFirst({ where: { id: input.fromAccountId, spaceId, isArchived: false } }),
      this.prisma.account.findFirst({ where: { id: input.toAccountId, spaceId, isArchived: false } }),
    ]);
    if (!source || !destination) throw new NotFoundException("Both accounts must be active and belong to this finance space.");
    if (source.currency !== destination.currency) throw new BadRequestException("Transfers require both accounts to use the same currency.");
    const amount = new Prisma.Decimal(input.amount);
    if (!amount.isPositive()) throw new BadRequestException("Transfer amount must be greater than zero.");
    return this.prisma.transfer.create({
      data: { spaceId, fromAccountId: source.id, toAccountId: destination.id, createdById: userId,
        amount, currency: source.currency, occurredAt: new Date(input.occurredAt), description: input.description?.trim() },
      select: { id: true, fromAccountId: true, toAccountId: true, amount: true, currency: true, occurredAt: true, description: true, createdAt: true },
    });
  }

  async list(userId: string, spaceId: string) {
    await this.spaces.requireMembership(userId, spaceId);
    return this.prisma.transfer.findMany({ where: { spaceId }, orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }], take: 100,
      select: { id: true, fromAccountId: true, toAccountId: true, amount: true, currency: true, occurredAt: true, description: true,
        fromAccount: { select: { name: true } }, toAccount: { select: { name: true } } } });
  }
}
