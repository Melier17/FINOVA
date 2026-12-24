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

    const alerts = [];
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

    return { currency, generatedAt: new Date().toISOString(), thresholdPercent: 80, alerts };
  }
}
