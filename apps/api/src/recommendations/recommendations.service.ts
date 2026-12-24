import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma, TransactionType } from "@prisma/client";
import { FinanceSpacesService } from "../finance-spaces/finance-spaces.service";
import { PrismaService } from "../database/prisma.service";

@Injectable()
export class RecommendationsService {
  constructor(private readonly prisma: PrismaService, private readonly spaces: FinanceSpacesService) {}

  async list(userId: string, spaceId: string, requestedCurrency?: string) {
    const membership = await this.spaces.requireMembership(userId, spaceId);
    const currency = requestedCurrency?.toUpperCase() ?? membership.space.defaultCurrency;
    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new BadRequestException("Currency must be a valid three-letter code.");
    }

    const to = new Date();
    to.setUTCHours(0, 0, 0, 0);
    const from = new Date(to);
    from.setUTCDate(from.getUTCDate() - 29);
    const where = { spaceId, currency, occurredAt: { gte: from, lt: new Date(to.getTime() + 86400000) } };

    const [totals, categoryTotals, budgets] = await Promise.all([
      this.prisma.transaction.groupBy({
        by: ["type"], where, _sum: { amount: true }, _count: { _all: true },
      }),
      this.prisma.transaction.groupBy({
        by: ["categoryId", "type"], where: { ...where, type: TransactionType.EXPENSE, categoryId: { not: null } },
        _sum: { amount: true },
      }),
      this.prisma.budget.findMany({
        where: { spaceId, currency, startsAt: { lte: to }, endsAt: { gte: to } },
        select: { id: true, name: true, amount: true, categoryId: true, startsAt: true, endsAt: true },
      }),
    ]);

    let income = new Prisma.Decimal(0);
    let expenses = new Prisma.Decimal(0);
    for (const row of totals) {
      if (row.type === TransactionType.INCOME) income = income.plus(row._sum.amount ?? 0);
      if (row.type === TransactionType.EXPENSE) expenses = expenses.plus(row._sum.amount ?? 0);
    }

    const categoryIds = categoryTotals.map((row) => row.categoryId).filter((id): id is string => id !== null);
    const categories = categoryIds.length
      ? await this.prisma.category.findMany({ where: { id: { in: categoryIds }, spaceId }, select: { id: true, name: true } })
      : [];
    const names = new Map(categories.map((category) => [category.id, category.name]));
    const recommendations: Array<Record<string, unknown>> = [];

    if (income.greaterThan(0) && expenses.greaterThan(income)) {
      recommendations.push({
        code: "EXPENSES_EXCEED_INCOME", priority: "high",
        title: "Tus gastos superan tus ingresos",
        message: "En los últimos 30 días registraste más gastos que ingresos. Revisa los gastos variables y verifica que todos los movimientos estén correctamente categorizados.",
        income: income.toFixed(4), expenses: expenses.toFixed(4),
        difference: expenses.minus(income).toFixed(4),
      });
    } else if (income.greaterThan(0) && expenses.lessThanOrEqualTo(income.mul("0.5"))) {
      recommendations.push({
        code: "POSITIVE_CASH_FLOW", priority: "info",
        title: "Flujo de caja positivo",
        message: "Tus gastos registrados representan como máximo la mitad de tus ingresos del periodo. Puedes revisar si deseas asignar parte del excedente a una meta de ahorro.",
        income: income.toFixed(4), expenses: expenses.toFixed(4),
        available: income.minus(expenses).toFixed(4),
      });
    }

    if (expenses.greaterThan(0)) {
      const largest = [...categoryTotals].sort((a, b) => {
        const left = new Prisma.Decimal(a._sum.amount ?? 0);
        const right = new Prisma.Decimal(b._sum.amount ?? 0);
        return right.comparedTo(left);
      })[0];
      if (largest?.categoryId) {
        const amount = new Prisma.Decimal(largest._sum.amount ?? 0);
        const share = amount.dividedBy(expenses).mul(100).toDecimalPlaces(2);
        if (share.greaterThanOrEqualTo(30)) {
          recommendations.push({
            code: "HIGH_CATEGORY_CONCENTRATION", priority: "medium",
            title: "Una categoría concentra buena parte de tus gastos",
            message: (names.get(largest.categoryId) ?? "Una categoría") + " representa el " + share.toFixed(2) + "% de tus gastos registrados. Comprueba si este nivel coincide con tu planificación.",
            categoryId: largest.categoryId, categoryName: names.get(largest.categoryId) ?? "Sin categoría",
            amount: amount.toFixed(4), sharePercent: share.toFixed(2),
          });
        }
      }
    }

    const budgetSpending = await Promise.all(budgets.map(async (budget) => {
      const endExclusive = new Date(budget.endsAt);
      endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
      const aggregate = await this.prisma.transaction.aggregate({
        where: {
          spaceId, categoryId: budget.categoryId, currency, type: TransactionType.EXPENSE,
          occurredAt: { gte: budget.startsAt, lt: endExclusive },
        },
        _sum: { amount: true },
      });
      return { budget, spent: aggregate._sum.amount ?? new Prisma.Decimal(0) };
    }));

    for (const { budget, spent: rawSpent } of budgetSpending) {
      const spent = new Prisma.Decimal(rawSpent);
      const limit = new Prisma.Decimal(budget.amount);
      const percent = spent.dividedBy(limit).mul(100);
      if (percent.greaterThanOrEqualTo(80)) {
        recommendations.push({
          code: "BUDGET_NEAR_LIMIT", priority: percent.greaterThanOrEqualTo(100) ? "high" : "medium",
          title: percent.greaterThanOrEqualTo(100) ? "Presupuesto superado" : "Presupuesto cerca del límite",
          message: "El presupuesto “" + budget.name + "” ha consumido el " + percent.toDecimalPlaces(2).toFixed(2) + "% de su límite en el periodo analizado.",
          budgetId: budget.id, spent: spent.toFixed(4), limit: limit.toFixed(4),
          percentageUsed: percent.toDecimalPlaces(2).toFixed(2),
        });
      }
    }

    return {
      currency,
      period: { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10), days: 30 },
      generatedAt: new Date().toISOString(),
      methodology: "Deterministic rules based on recorded transactions and active budgets; not financial advice.",
      recommendations,
    };
  }
}
