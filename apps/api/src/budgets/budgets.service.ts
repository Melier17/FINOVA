import { BadRequestException, Injectable } from "@nestjs/common";
import { BudgetPeriod, CategoryType, Prisma } from "@prisma/client";
import { FinanceSpacesService } from "../finance-spaces/finance-spaces.service";
import { PrismaService } from "../database/prisma.service";
import { CreateBudgetDto } from "./dto/create-budget.dto";

@Injectable()
export class BudgetsService {
  constructor(private readonly prisma: PrismaService, private readonly spaces: FinanceSpacesService) {}
  async create(userId: string, spaceId: string, input: CreateBudgetDto) {
    const membership = await this.spaces.requireMembership(userId, spaceId);
    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(input.endsAt);
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime()) || endsAt <= startsAt) {
      throw new BadRequestException("Budget end date must be later than its start date.");
    }
    const amount = new Prisma.Decimal(input.amount);
    if (!amount.isPositive()) throw new BadRequestException("Budget amount must be greater than zero.");
    const category = await this.prisma.category.findFirst({ where: { id: input.categoryId, spaceId, isArchived: false, type: CategoryType.EXPENSE } });
    if (!category) throw new BadRequestException("Budget category must be an active expense category in this finance space.");
    const currency = input.currency ?? membership.space.defaultCurrency;
    return this.prisma.budget.create({ data: { spaceId, categoryId: category.id, name: input.name.trim(), amount, currency,
      period: input.period ?? BudgetPeriod.MONTHLY, startsAt, endsAt },
      select: { id: true, categoryId: true, name: true, amount: true, currency: true, period: true, startsAt: true, endsAt: true, createdAt: true } });
  }
  async list(userId: string, spaceId: string) {
    await this.spaces.requireMembership(userId, spaceId);
    const budgets = await this.prisma.budget.findMany({
      where: { spaceId },
      orderBy: [{ startsAt: "desc" }, { createdAt: "desc" }],
      select: {
        id: true, categoryId: true, name: true, amount: true, currency: true, period: true, startsAt: true, endsAt: true,
        category: { select: { name: true, color: true } },
      },
    });

    return Promise.all(budgets.map(async (budget) => {
      const dayAfterEnd = new Date(budget.endsAt);
      dayAfterEnd.setUTCDate(dayAfterEnd.getUTCDate() + 1);
      const expenses = await this.prisma.transaction.aggregate({
        where: {
          spaceId,
          categoryId: budget.categoryId,
          type: "EXPENSE",
          currency: budget.currency,
          occurredAt: { gte: budget.startsAt, lt: dayAfterEnd },
        },
        _sum: { amount: true },
      });
      const spent = expenses._sum.amount ?? new Prisma.Decimal(0);
      const remaining = new Prisma.Decimal(budget.amount).minus(spent);
      const percentage = spent.dividedBy(budget.amount).mul(100).toDecimalPlaces(2);
      return {
        ...budget,
        spent: spent.toFixed(4),
        remaining: remaining.toFixed(4),
        percentageUsed: percentage.toFixed(2),
        isExceeded: spent.greaterThan(budget.amount),
      };
    }));
  }
}
