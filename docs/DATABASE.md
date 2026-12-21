# Database design

FINOVA uses PostgreSQL with Prisma. The initial domain model is organized around finance spaces, so personal and family workspaces share one architecture while their records remain scoped to a space.

## Core entities

- **User**: account identity and password hash.
- **FinanceSpace**: personal or family workspace with a configurable default currency.
- **SpaceMember**: membership and role (owner, admin, member) within a workspace.
- **Account**: cash, bank, savings, credit, or other account, with an opening balance.
- **Category**: income or expense classification scoped to a workspace.
- **Transaction**: income, expense, or transfer record with exact amount, currency, and date.
- **Budget**: category spending limit over a date range.

## Data integrity and isolation

Every space-owned query must be scoped by the authenticated user's active membership in that same space. Never trust a client-supplied space identifier without checking membership and role on the server.

When creating a transaction, validate that its account and optional category belong to the same finance space. Validate the transaction type against the category type. Transfers must later be represented as a balanced pair of ledger entries or a dedicated transfer aggregate; do not treat them as ordinary income or expense.

Use PostgreSQL DECIMAL(19,4) / Prisma Decimal for money. Do not convert monetary values to JavaScript floating-point numbers for calculations. Currency is explicit on accounts, transactions, and budgets; cross-currency conversion is a separate, auditable operation.

## Security and lifecycle

- Password hashes are stored in password_hash; authentication and password hashing are not implemented by this schema alone.
- Membership checks and role authorization must be enforced in the API.
- Preserve financial history. Prefer reversal/correction records and audit history over silently rewriting posted financial events.
- No bank connection or automatic movement of money is part of the initial model.
- Add migrations through Prisma and review them before production deployment.

## Initial setup

1. Copy .env.example to .env and set a local PostgreSQL DATABASE_URL.
2. Install dependencies from the repository root with npm install.
3. Generate the Prisma client with npm run db:generate --workspace @finova/api.
4. Create and apply a development migration with npm run db:migrate --workspace @finova/api -- --name init.
5. Deploy reviewed migrations with npm run db:deploy --workspace @finova/api.

The migration has not been generated or applied by this repository change. Do not consider the database ready until PostgreSQL is configured and the migration has run successfully.
