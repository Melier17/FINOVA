import { Prisma } from "@prisma/client";
import { AlertsService } from "./alerts.service";

describe("AlertsService", () => {
  const spaces = {
    requireMembership: jest.fn().mockResolvedValue({ space: { defaultCurrency: "COP" } }),
  };
  const prisma = {
    budget: { findMany: jest.fn() },
    transaction: { aggregate: jest.fn(), groupBy: jest.fn().mockResolvedValue([]) },
    category: { findMany: jest.fn().mockResolvedValue([]) },
  };
  const service = new AlertsService(prisma as never, spaces as never);

  beforeEach(() => jest.clearAllMocks());

  it("returns warning and critical alerts at the budget thresholds", async () => {
    prisma.budget.findMany.mockResolvedValue([
      {
        id: "budget-warning",
        name: "Mercado",
        amount: new Prisma.Decimal("1000"),
        currency: "COP",
        startsAt: new Date("2026-01-01T00:00:00.000Z"),
        endsAt: new Date("2027-01-01T00:00:00.000Z"),
        categoryId: "category-market",
        category: { name: "Mercado" },
      },
      {
        id: "budget-critical",
        name: "Transporte",
        amount: new Prisma.Decimal("1000"),
        currency: "COP",
        startsAt: new Date("2026-01-01T00:00:00.000Z"),
        endsAt: new Date("2027-01-01T00:00:00.000Z"),
        categoryId: "category-transport",
        category: { name: "Transporte" },
      },
    ]);
    prisma.transaction.aggregate
      .mockResolvedValueOnce({ _sum: { amount: new Prisma.Decimal("850") } })
      .mockResolvedValueOnce({ _sum: { amount: new Prisma.Decimal("1200") } });

    const result = await service.list("user", "space");

    expect(result.alerts).toHaveLength(2);
    expect(result.alerts[0].severity).toBe("warning");
    expect(result.alerts[0].percentageUsed).toBe("85.00");
    expect(result.alerts[1].severity).toBe("critical");
    expect(result.alerts[1].percentageUsed).toBe("120.00");
  });

  it("detects a 50 percent spending increase by category", async () => {
    prisma.budget.findMany.mockResolvedValue([]);
    prisma.transaction.groupBy
      .mockResolvedValueOnce([{ categoryId: "category-market", _sum: { amount: new Prisma.Decimal("1500") } }])
      .mockResolvedValueOnce([{ categoryId: "category-market", _sum: { amount: new Prisma.Decimal("1000") } }]);
    prisma.category.findMany.mockResolvedValue([{ id: "category-market", name: "Mercado" }]);
    const result = await service.list("user", "space");
    const spike = result.alerts.find((alert) => alert.code === "UNUSUAL_SPENDING_INCREASE");
    expect(spike).toBeDefined();
    expect(spike?.increasePercent).toBe("50.00");
    expect(spike?.severity).toBe("warning");
  });

  it("rejects malformed currency filters", async () => {
    await expect(service.list("user", "space", "COPX")).rejects.toThrow(
      "Currency must be a valid three-letter code.",
    );
    expect(prisma.budget.findMany).not.toHaveBeenCalled();
  });
});
