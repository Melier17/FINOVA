import { BadRequestException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { TransfersService } from "./transfers.service";

describe("TransfersService", () => {
  const spaces = { requireMembership: jest.fn().mockResolvedValue({}) };
  const prisma = {
    account: { findFirst: jest.fn() },
    transfer: { create: jest.fn() },
  };
  const service = new TransfersService(prisma as never, spaces as never);
  const input = {
    fromAccountId: "source",
    toAccountId: "destination",
    amount: "125.50",
    occurredAt: "2026-12-24T12:00:00.000Z",
  };

  beforeEach(() => jest.clearAllMocks());

  it("rejects transfers between the same account", async () => {
    await expect(service.create("user", "space", { ...input, toAccountId: "source" }))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.account.findFirst).not.toHaveBeenCalled();
  });

  it("rejects accounts with different currencies", async () => {
    prisma.account.findFirst
      .mockResolvedValueOnce({ id: "source", currency: "COP" })
      .mockResolvedValueOnce({ id: "destination", currency: "USD" });
    await expect(service.create("user", "space", input))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.transfer.create).not.toHaveBeenCalled();
  });

  it("creates a transfer using an exact Decimal amount", async () => {
    prisma.account.findFirst
      .mockResolvedValueOnce({ id: "source", currency: "COP" })
      .mockResolvedValueOnce({ id: "destination", currency: "COP" });
    prisma.transfer.create.mockResolvedValue({ id: "transfer-1" });

    await service.create("user", "space", input);

    const createArgs = prisma.transfer.create.mock.calls[0][0];
    expect(createArgs.data.amount).toBeInstanceOf(Prisma.Decimal);
    expect(createArgs.data.amount.toFixed(2)).toBe("125.50");
    expect(createArgs.data.currency).toBe("COP");
  });
});
