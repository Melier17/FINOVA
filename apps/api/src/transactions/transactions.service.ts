import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { CategoryType, Prisma, TransactionType } from "@prisma/client";
import { FinanceSpacesService } from "../finance-spaces/finance-spaces.service";
import { PrismaService } from "../database/prisma.service";
import { CreateTransactionDto } from "./dto/create-transaction.dto";

@Injectable()
export class TransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly spaces: FinanceSpacesService,
  ) {}

  async create(userId: string, spaceId: string, accountId: string, input: CreateTransactionDto) {
    await this.spaces.requireMembership(userId, spaceId);
    if (input.type === TransactionType.TRANSFER) {
      throw new BadRequestException("Transfers are not enabled yet; use income or expense transactions.");
    }

    const account = await this.prisma.account.findFirst({
      where: { id: accountId, spaceId, isArchived: false },
    });
    if (!account) throw new NotFoundException("Active account was not found in this finance space.");

    const currency = input.currency ?? account.currency;
    if (currency !== account.currency) {
      throw new BadRequestException("Transaction currency must match the account currency.");
    }

    if (input.categoryId) {
      const category = await this.prisma.category.findFirst({
        where: {
          id: input.categoryId,
          spaceId,
          isArchived: false,
          type: input.type === TransactionType.INCOME ? CategoryType.INCOME : CategoryType.EXPENSE,
        },
      });
      if (!category) throw new BadRequestException("Category must belong to this space and match the transaction type.");
    }

    return this.prisma.transaction.create({
      data: {
        spaceId,
        accountId,
        categoryId: input.categoryId,
        createdById: userId,
        type: input.type,
        amount: new Prisma.Decimal(input.amount),
        currency,
        occurredAt: new Date(input.occurredAt),
        description: input.description?.trim(),
      },
      select: {
        id: true, spaceId: true, accountId: true, categoryId: true,
        type: true, amount: true, currency: true, occurredAt: true, description: true,
        createdAt: true,
      },
    });
  }

  async list(userId: string, spaceId: string, accountId: string) {
    await this.spaces.requireMembership(userId, spaceId);
    const account = await this.prisma.account.findFirst({ where: { id: accountId, spaceId } });
    if (!account) throw new NotFoundException("Account was not found.");
    return this.prisma.transaction.findMany({
      where: { spaceId, accountId },
      orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
      take: 100,
      select: {
        id: true, type: true, amount: true, currency: true, description: true,
        occurredAt: true, category: { select: { id: true, name: true, color: true } },
      },
    });
  }
}
