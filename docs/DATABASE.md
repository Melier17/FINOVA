# Data model — initial design

PostgreSQL is the planned system of record. Prisma will provide schema management and typed database access.

## Core entities
- User: authenticated person.
- FinanceSpace: personal or family financial workspace.
- SpaceMember: user membership and role in a workspace.
- Account: manually maintained account or cash wallet.
- Category: classification for income and expenses.
- Transaction: financial event with amount, currency, date, type, and category.
- Budget: spending limit scoped to a space and optionally a category.
- Alert: notification about a defined condition.
- Report: generated summary for a period.
- FinancialInsight: deterministic analysis, optionally explained by an AI provider.

## Isolation
Every financial record must be associated with a finance space. API queries must enforce membership and role checks on the server. Client-side filtering is not an authorization boundary.

## Monetary values
Use PostgreSQL `DECIMAL` / Prisma `Decimal` for monetary amounts. Do not use JavaScript floating-point arithmetic for persisted financial values. Currency is explicit on monetary records; conversions require an explicit exchange-rate source and timestamp.

## Design status
This describes the intended model. Schema and migrations will be introduced after access-control and transaction invariants are reviewed.
