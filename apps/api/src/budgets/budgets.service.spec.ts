import { BadRequestException } from "@nestjs/common";
import { BudgetPeriod } from "@prisma/client";
import { BudgetsService } from "./budgets.service";

describe("BudgetsService", () => {
  const spaces = {
    requireMembership: jest.fn().mockResolvedValue({ space: { defaultCurrency: "COP" } }),
  };
  const prisma = {
    category: { findFirst: jest.fn() },
    budget: { create: jest.fn() },
  };
  const service = new BudgetsService(prisma as never, spaces as never);
  const input = {
    categoryId: "category-1",
    name: "Mercado",
    amount: "500000",
    startsAt: "2026-12-01",
    endsAt: "2026-12-31",
    period: BudgetPeriod.MONTHLY,
  };

  beforeEach(() => jest.clearAllMocks());

  it("rejects an end date before the start date", async () => {
    await expect(service.create("user", "space", { ...input, endsAt: "2026-11-30" }))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.category.findFirst).not.toHaveBeenCalled();
  });

  it("rejects a category that is not an active expense category", async () => {
    prisma.category.findFirst.mockResolvedValue(null);
    await expect(service.create("user", "space", input))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.budget.create).not.toHaveBeenCalled();
  });

  it("creates a budget in the finance space default currency", async () => {
    prisma.category.findFirst.mockResolvedValue({ id: "category-1" });
    prisma.budget.create.mockResolvedValue({ id: "budget-1" });

    await service.create("user", "space", input);

    const createArgs = prisma.budget.create.mock.calls[0][0];
    expect(createArgs.data.currency).toBe("COP");
    expect(createArgs.data.amount.toString()).toBe("500000");
    expect(createArgs.data.categoryId).toBe("category-1");
  });
});
