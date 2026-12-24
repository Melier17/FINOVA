import { Prisma } from "@prisma/client";
import { RecommendationsService } from "./recommendations.service";

describe("RecommendationsService", () => {
  const spaces = {
    requireMembership: jest.fn().mockResolvedValue({ space: { defaultCurrency: "COP" } }),
  };
  const prisma = {
    transaction: { groupBy: jest.fn(), aggregate: jest.fn() },
    budget: { findMany: jest.fn() },
    category: { findMany: jest.fn() },
  };
  const service = new RecommendationsService(prisma as never, spaces as never);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.transaction.groupBy
      .mockResolvedValueOnce([
        { type: "INCOME", _sum: { amount: new Prisma.Decimal("1000") }, _count: { _all: 2 } },
        { type: "EXPENSE", _sum: { amount: new Prisma.Decimal("1200") }, _count: { _all: 4 } },
      ])
      .mockResolvedValueOnce([]);
    prisma.transaction.aggregate.mockResolvedValue({ _sum: { amount: new Prisma.Decimal(0) } });
    prisma.budget.findMany.mockResolvedValue([]);
    prisma.category.findMany.mockResolvedValue([]);
  });

  it("recommends reviewing expenses when they exceed income", async () => {
    const result = await service.list("user", "space");
    expect(result.recommendations[0].code).toBe("EXPENSES_EXCEED_INCOME");
    expect(result.recommendations[0].difference).toBe("200.0000");
  });

  it("rejects an invalid currency before querying financial data", async () => {
    await expect(service.list("user", "space", "COPX")).rejects.toThrow(
      "Currency must be a valid three-letter code.",
    );
    expect(prisma.transaction.groupBy).not.toHaveBeenCalled();
  });

  it("suggests a savings goal when recorded expenses are at most half of income", async () => {
    prisma.transaction.groupBy
      .mockReset()
      .mockResolvedValueOnce([
        { type: "INCOME", _sum: { amount: new Prisma.Decimal("1000") }, _count: { _all: 1 } },
        { type: "EXPENSE", _sum: { amount: new Prisma.Decimal("400") }, _count: { _all: 1 } },
      ])
      .mockResolvedValueOnce([]);
    const result = await service.list("user", "space");
    expect(result.recommendations[0].code).toBe("POSITIVE_CASH_FLOW");
    expect(result.recommendations[0].available).toBe("600.0000");
  });

  it("identifies a category that represents at least 30% of expenses", async () => {
    prisma.transaction.groupBy
      .mockReset()
      .mockResolvedValueOnce([
        { type: "INCOME", _sum: { amount: new Prisma.Decimal("2000") }, _count: { _all: 1 } },
        { type: "EXPENSE", _sum: { amount: new Prisma.Decimal("1000") }, _count: { _all: 3 } },
      ])
      .mockResolvedValueOnce([
        { categoryId: "category-1", type: "EXPENSE", _sum: { amount: new Prisma.Decimal("400") } },
      ]);
    prisma.category.findMany.mockResolvedValue([{ id: "category-1", name: "Mercado" }]);

    const result = await service.list("user", "space");
    const recommendation = result.recommendations.find(
      (item) => item.code === "HIGH_CATEGORY_CONCENTRATION",
    );
    expect(recommendation).toMatchObject({
      categoryName: "Mercado",
      amount: "400.0000",
      sharePercent: "40.00",
    });
  });

  it("warns when an active budget reaches 80% of its limit", async () => {
    prisma.transaction.groupBy
      .mockReset()
      .mockResolvedValueOnce([
        { type: "INCOME", _sum: { amount: new Prisma.Decimal("2000") }, _count: { _all: 1 } },
        { type: "EXPENSE", _sum: { amount: new Prisma.Decimal("0") }, _count: { _all: 0 } },
      ])
      .mockResolvedValueOnce([]);
    prisma.budget.findMany.mockResolvedValue([{
      id: "budget-1",
      name: "Mercado mensual",
      amount: new Prisma.Decimal("1000"),
      categoryId: "category-1",
      endsAt: new Date("2026-12-31T00:00:00.000Z"),
      startsAt: new Date("2026-12-01T00:00:00.000Z"),
    }]);
    prisma.transaction.aggregate.mockResolvedValue({
      _sum: { amount: new Prisma.Decimal("850") },
    });

    const result = await service.list("user", "space");
    const recommendation = result.recommendations.find(
      (item) => item.code === "BUDGET_NEAR_LIMIT",
    );
    expect(recommendation).toMatchObject({
      priority: "medium",
      spent: "850.0000",
      limit: "1000.0000",
      percentageUsed: "85.00",
    });
  });
});
