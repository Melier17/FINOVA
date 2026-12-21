-- Initial FINOVA PostgreSQL schema.
CREATE TYPE "FinanceSpaceType" AS ENUM ('PERSONAL', 'FAMILY');
CREATE TYPE "SpaceRole" AS ENUM ('OWNER', 'ADMIN', 'MEMBER');
CREATE TYPE "AccountType" AS ENUM ('CASH', 'BANK', 'SAVINGS', 'CREDIT', 'OTHER');
CREATE TYPE "TransactionType" AS ENUM ('INCOME', 'EXPENSE', 'TRANSFER');
CREATE TYPE "CategoryType" AS ENUM ('INCOME', 'EXPENSE');
CREATE TYPE "BudgetPeriod" AS ENUM ('WEEKLY', 'MONTHLY', 'YEARLY');

CREATE TABLE "users" (
  "id" UUID NOT NULL,
  "email" VARCHAR(254) NOT NULL,
  "password_hash" VARCHAR(255) NOT NULL,
  "display_name" VARCHAR(100) NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

CREATE TABLE "finance_spaces" (
  "id" UUID NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  "type" "FinanceSpaceType" NOT NULL,
  "owner_id" UUID NOT NULL,
  "default_currency" CHAR(3) NOT NULL DEFAULT 'COP',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "finance_spaces_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "finance_spaces_owner_id_idx" ON "finance_spaces"("owner_id");

CREATE TABLE "space_members" (
  "id" UUID NOT NULL,
  "space_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "role" "SpaceRole" NOT NULL DEFAULT 'MEMBER',
  "joined_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "space_members_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "space_members_space_id_user_id_key" ON "space_members"("space_id", "user_id");
CREATE INDEX "space_members_user_id_idx" ON "space_members"("user_id");

CREATE TABLE "accounts" (
  "id" UUID NOT NULL,
  "space_id" UUID NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  "type" "AccountType" NOT NULL,
  "currency" CHAR(3) NOT NULL DEFAULT 'COP',
  "opening_balance" DECIMAL(19,4) NOT NULL DEFAULT 0,
  "is_archived" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "accounts_space_id_idx" ON "accounts"("space_id");

CREATE TABLE "categories" (
  "id" UUID NOT NULL,
  "space_id" UUID NOT NULL,
  "name" VARCHAR(80) NOT NULL,
  "type" "CategoryType" NOT NULL,
  "color" VARCHAR(7),
  "is_archived" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "categories_space_id_name_type_key" ON "categories"("space_id", "name", "type");
CREATE INDEX "categories_space_id_type_idx" ON "categories"("space_id", "type");

CREATE TABLE "transactions" (
  "id" UUID NOT NULL,
  "space_id" UUID NOT NULL,
  "account_id" UUID NOT NULL,
  "category_id" UUID,
  "created_by_id" UUID NOT NULL,
  "type" "TransactionType" NOT NULL,
  "amount" DECIMAL(19,4) NOT NULL,
  "currency" CHAR(3) NOT NULL,
  "description" VARCHAR(500),
  "occurred_at" TIMESTAMPTZ(3) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "transactions_space_id_occurred_at_idx" ON "transactions"("space_id", "occurred_at");
CREATE INDEX "transactions_account_id_occurred_at_idx" ON "transactions"("account_id", "occurred_at");
CREATE INDEX "transactions_category_id_occurred_at_idx" ON "transactions"("category_id", "occurred_at");

CREATE TABLE "transfers" (
  "id" UUID NOT NULL,
  "space_id" UUID NOT NULL,
  "from_account_id" UUID NOT NULL,
  "to_account_id" UUID NOT NULL,
  "created_by_id" UUID NOT NULL,
  "amount" DECIMAL(19,4) NOT NULL,
  "currency" CHAR(3) NOT NULL,
  "occurred_at" TIMESTAMPTZ(3) NOT NULL,
  "description" VARCHAR(500),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "transfers_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "transfers_space_id_occurred_at_idx" ON "transfers"("space_id", "occurred_at");
CREATE INDEX "transfers_from_account_id_occurred_at_idx" ON "transfers"("from_account_id", "occurred_at");
CREATE INDEX "transfers_to_account_id_occurred_at_idx" ON "transfers"("to_account_id", "occurred_at");

CREATE TABLE "budgets" (
  "id" UUID NOT NULL,
  "space_id" UUID NOT NULL,
  "category_id" UUID NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  "amount" DECIMAL(19,4) NOT NULL,
  "currency" CHAR(3) NOT NULL,
  "period" "BudgetPeriod" NOT NULL DEFAULT 'MONTHLY',
  "starts_at" DATE NOT NULL,
  "ends_at" DATE NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "budgets_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "budgets_space_id_starts_at_ends_at_idx" ON "budgets"("space_id", "starts_at", "ends_at");
CREATE INDEX "budgets_category_id_idx" ON "budgets"("category_id");

ALTER TABLE "finance_spaces" ADD CONSTRAINT "finance_spaces_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "space_members" ADD CONSTRAINT "space_members_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "finance_spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "space_members" ADD CONSTRAINT "space_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "finance_spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "categories" ADD CONSTRAINT "categories_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "finance_spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "finance_spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "finance_spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_from_account_id_fkey" FOREIGN KEY ("from_account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_to_account_id_fkey" FOREIGN KEY ("to_account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "finance_spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
