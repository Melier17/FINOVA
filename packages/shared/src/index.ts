export const PRODUCT_NAME = "FINOVA";
export const PRODUCT_TAGLINE = "Finanzas personales y familiares con información clara.";

export type FinanceSpaceType = "PERSONAL" | "FAMILY";
export type TransactionType = "INCOME" | "EXPENSE";

export interface HealthResponse {
  status: "ok";
  service: string;
}
