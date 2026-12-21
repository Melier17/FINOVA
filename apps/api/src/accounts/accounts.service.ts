import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, TransactionType } from "@prisma/client";
import { FinanceSpacesService } from "../finance-spaces/finance-spaces.service";
import { PrismaService } from "../database/prisma.service";
import { CreateAccountDto } from "./dto/create-account.dto";

@Injectable()
export class AccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly spaces: FinanceSpacesService,
  ) {}

  async create(userId: string, spaceId: string, input: CreateAccountDto) {
    const membership = await this.spaces.requireMembership(userId, spaceId);
    return this.prisma.account.create({
      data: {
        spaceId: membership.spaceId,
        name: input.name.trim(),
        type: input.type,
        currency: input.currency ?? membership.space.defaultCurrency,
        openingBalance: new Prisma.Decimal(input.openingBalance ?? "0"),
      },
      select: {
        id: true, spaceId: true, name: true, type: true, currency: true,
        openingBalance: true, isArchived: true, createdAt: true,
      },
    });
  }

  async list(userId: string, spaceId: string) {
    await this.spaces.requireMembership(userId, spaceId);
    const accounts = await this.prisma.account.findMany({
      where: { spaceId, isArchived: false },
      orderBy: { createdAt: "asc" },
      select: {
        id: true, name: true, type: true, currency: true,
        openingBalance: true, createdAt: true,
      },
    });

    const [totals, outgoing, incoming] = await Promise.all([this.prisma.transaction.groupBy({
      by: ["accountId", "type"],
      where: { spaceId, accountId: { in: accounts.map((account) => account.id) } },
      _sum: { amount: true },
    }), this.prisma.transfer.groupBy({
      by: ["fromAccountId"],
      where: { spaceId, fromAccountId: { in: accounts.map((account) => account.id) } },
      _sum: { amount: true },
    }), this.prisma.transfer.groupBy({
      by: ["toAccountId"],
      where: { spaceId, toAccountId: { in: accounts.map((account) => account.id) } },
      _sum: { amount: true },
    })]);

    return accounts.map((account) => {
      let balance = new Prisma.Decimal(account.openingBalance);
      for (const total of totals) {
        if (total.accountId !== account.id || !total._sum.amount) continue;
        if (total.type === TransactionType.INCOME) balance = balance.plus(total._sum.amount);
        if (total.type === TransactionType.EXPENSE) balance = balance.minus(total._sum.amount);
      }
      for (const transfer of outgoing) {
        if (transfer.fromAccountId === account.id && transfer._sum.amount) balance = balance.minus(transfer._sum.amount);
      }
      for (const transfer of incoming) {
        if (transfer.toAccountId === account.id && transfer._sum.amount) balance = balance.plus(transfer._sum.amount);
      }
      return { ...account, balance: balance.toFixed(4) };
    });
  }

  async archive(userId: string, spaceId: string, accountId: string) {
    await this.spaces.requireManager(userId, spaceId);
    const account = await this.prisma.account.findFirst({ where: { id: accountId, spaceId } });
    if (!account) throw new NotFoundException("Account was not found.");
    return this.prisma.account.update({
      where: { id: account.id },
      data: { isArchived: true },
      select: { id: true, name: true, isArchived: true },
    });
  }
}
