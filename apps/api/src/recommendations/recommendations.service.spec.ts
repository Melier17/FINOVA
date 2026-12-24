import { Prisma } from "@prisma/client";
import { RecommendationsService } from "./recommendations.service";

describe("RecommendationsService", () => {
  const spaces = {
    requireMembership: jest.fn().mockResolvedValue({ space: { defaultCurrency: "COP" } }),
  };
  const prisma = {
    transaction: { groupBy: jest.fn() },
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
});
