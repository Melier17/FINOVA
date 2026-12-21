import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma, TransactionType } from "@prisma/client";
import { FinanceSpacesService } from "../finance-spaces/finance-spaces.service";
import { PrismaService } from "../database/prisma.service";
import { ReportRangeDto } from "./dto/report-range.dto";

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService, private readonly spaces: FinanceSpacesService) {}

  async summary(userId: string, spaceId: string, range: ReportRangeDto) {
    const membership = await this.spaces.requireMembership(userId, spaceId);
    const from = new Date(range.from);
    const to = new Date(range.to);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || to < from) {
      throw new BadRequestException("Report end date must be on or after its start date.");
    }
    const endExclusive = new Date(to);
    endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
    const currency = range.currency ?? membership.space.defaultCurrency;
    const where = { spaceId, currency, occurredAt: { gte: from, lt: endExclusive } };

    const [totals, categoryTotals] = await Promise.all([
      this.prisma.transaction.groupBy({ by: ["type"], where, _sum: { amount: true }, _count: { _all: true } }),
      this.prisma.transaction.groupBy({ by: ["categoryId", "type"], where: { ...where, categoryId: { not: null } }, _sum: { amount: true }, _count: { _all: true } }),
    ]);

    let income = new Prisma.Decimal(0);
    let expenses = new Prisma.Decimal(0);
    for (const total of totals) {
      if (total.type === TransactionType.INCOME && total._sum.amount) income = income.plus(total._sum.amount);
      if (total.type === TransactionType.EXPENSE && total._sum.amount) expenses = expenses.plus(total._sum.amount);
    }
    const categoryIds = categoryTotals.map((item) => item.categoryId).filter((id): id is string => id !== null);
    const categories = await this.prisma.category.findMany({ where: { id: { in: categoryIds }, spaceId }, select: { id: true, name: true, color: true } });
    const categoryMap = new Map(categories.map((category) => [category.id, category]));

    return {
      period: { from: range.from, to: range.to },
      currency,
      totals: {
        income: income.toFixed(4),
        expenses: expenses.toFixed(4),
        net: income.minus(expenses).toFixed(4),
        transactionCount: totals.reduce((count, item) => count + item._count._all, 0),
      },
      categories: categoryTotals.map((item) => ({
        categoryId: item.categoryId,
        name: item.categoryId ? categoryMap.get(item.categoryId)?.name ?? "Uncategorized" : "Uncategorized",
        color: item.categoryId ? categoryMap.get(item.categoryId)?.color ?? null : null,
        type: item.type,
        amount: (item._sum.amount ?? new Prisma.Decimal(0)).toFixed(4),
        transactionCount: item._count._all,
      })),
    };
  }
}
