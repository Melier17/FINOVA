import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { FinanceSpacesService } from "../finance-spaces/finance-spaces.service";
import { PrismaService } from "../database/prisma.service";

const BUDGET_WARNING_PERCENT = new Prisma.Decimal(80);

@Injectable()
export class AlertsService {
  constructor(private readonly prisma: PrismaService, private readonly spaces: FinanceSpacesService) {}

  async list(userId: string, spaceId: string, requestedCurrency?: string) {
    const membership = await this.spaces.requireMembership(userId, spaceId);
    const currency = requestedCurrency?.toUpperCase() ?? membership.space.defaultCurrency;
    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new BadRequestException("Currency must be a valid three-letter code.");
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const budgets = await this.prisma.budget.findMany({
      where: { spaceId, currency, startsAt: { lte: today }, endsAt: { gte: today } },
      orderBy: { endsAt: "asc" },
      select: {
        id: true, name: true, amount: true, currency: true, startsAt: true, endsAt: true,
        categoryId: true, category: { select: { name: true } },
      },
    });

    const alerts: Array<Record<string, unknown>> = [];
    for (const budget of budgets) {
      const endExclusive = new Date(budget.endsAt);
      endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
      const aggregate = await this.prisma.transaction.aggregate({
        where: {
          spaceId, categoryId: budget.categoryId, currency,
          type: "EXPENSE",
          occurredAt: { gte: budget.startsAt, lt: endExclusive },
        },
        _sum: { amount: true },
      });
      const spent = aggregate._sum.amount ?? new Prisma.Decimal(0);
      const limit = new Prisma.Decimal(budget.amount);
      const percentage = spent.dividedBy(limit).mul(100).toDecimalPlaces(2);
      if (percentage.lessThan(BUDGET_WARNING_PERCENT)) continue;

      const exceeded = spent.greaterThan(limit);
      alerts.push({
        id: budget.id,
        code: exceeded ? "BUDGET_EXCEEDED" : "BUDGET_THRESHOLD",
        severity: exceeded ? "critical" : "warning",
        title: exceeded ? "Presupuesto superado" : "Presupuesto cerca del límite",
        message: exceeded
          ? `El gasto de ${budget.category.name} superó el presupuesto “${budget.name}”.`
          : `El gasto de ${budget.category.name} alcanzó el ${percentage.toFixed(2)}% del presupuesto “${budget.name}”.`,
        currency,
        spent: spent.toFixed(4),
        limit: limit.toFixed(4),
        percentageUsed: percentage.toFixed(2),
        startsAt: budget.startsAt,
        endsAt: budget.endsAt,
      });
    }

    // Compare the latest 30 days with the preceding 30 days by expense category.
    const recentStart = new Date(today);
    recentStart.setUTCDate(recentStart.getUTCDate() - 29);
    const previousStart = new Date(recentStart);
    previousStart.setUTCDate(previousStart.getUTCDate() - 30);

    const [recentGroups, previousGroups] = await Promise.all([
      this.prisma.transaction.groupBy({
        by: ["categoryId"],
        where: { spaceId, currency, type: "EXPENSE", categoryId: { not: null }, occurredAt: { gte: recentStart, lt: new Date(today.getTime() + 86400000) } },
        _sum: { amount: true },
      }),
      this.prisma.transaction.groupBy({
        by: ["categoryId"],
        where: { spaceId, currency, type: "EXPENSE", categoryId: { not: null }, occurredAt: { gte: previousStart, lt: recentStart } },
        _sum: { amount: true },
      }),
    ]);
    const previousByCategory = new Map(recentGroups.length >= 0 ? previousGroups.map((item) => [item.categoryId, item._sum.amount ?? new Prisma.Decimal(0)]) : []);
    const recentIds = recentGroups.filter((item) => item.categoryId !== null).map((item) => item.categoryId as string);
    const categoryRows = recentIds.length ? await this.prisma.category.findMany({ where: { id: { in: recentIds }, spaceId }, select: { id: true, name: true } }) : [];
    const categoryNames = new Map(categoryRows.map((category) => [category.id, category.name]));

    for (const item of recentGroups) {
      if (!item.categoryId) continue;
      const recentSpend = item._sum.amount ?? new Prisma.Decimal(0);
      const previousSpend = previousByCategory.get(item.categoryId) ?? new Prisma.Decimal(0);
      if (previousSpend.lessThanOrEqualTo(0)) continue;
      const increase = recentSpend.minus(previousSpend);
      const increasePercent = increase.dividedBy(previousSpend).mul(100).toDecimalPlaces(2);
      if (increasePercent.lessThan(50)) continue;
      alerts.push({
        id: "spending-spike-" + item.categoryId,
        code: "UNUSUAL_SPENDING_INCREASE",
        severity: increasePercent.greaterThanOrEqualTo(100) ? "critical" : "warning",
        title: "Aumento inusual de gastos",
        message: "Tus gastos en " + (categoryNames.get(item.categoryId) ?? "esta categoría") + " aumentaron un " + increasePercent.toFixed(2) + "% frente a los 30 días anteriores.",
        currency, recentSpend: recentSpend.toFixed(4), previousSpend: previousSpend.toFixed(4),
        increaseAmount: increase.toFixed(4), increasePercent: increasePercent.toFixed(2), periodDays: 30,
      });
    }

    return { currency, generatedAt: new Date().toISOString(), thresholdPercent: 80, alerts };
  }
}
