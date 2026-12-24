# API reference

The API is served by the NestJS application in `apps/api`. The global route prefix is `/api`.

## Health checks

- `GET /api/health`: confirms the HTTP process is responding.
- `GET /api/health/ready`: confirms PostgreSQL can answer a readiness query; returns `503` otherwise.

## Authentication

All request bodies are validated by a global NestJS validation pipe. Unknown properties are rejected.

### Register

`POST /api/auth/register`

```json
{
  "email": "person@example.com",
  "password": "a-long-password-of-at-least-12",
  "displayName": "Alex"
}
```

Creates an account and its initial personal finance space in one database transaction. The initial space is named `Mis finanzas`, uses COP as its default currency, and grants the creator the `OWNER` role.

Passwords are hashed with bcrypt (12 salt rounds). The response includes a 15-minute bearer access token and a user profile; the password hash is never returned.

### Login

`POST /api/auth/login`

```json
{
  "email": "person@example.com",
  "password": "a-long-password-of-at-least-12"
}
```

Returns an access token and profile. Invalid credentials receive a generic `401` response.

### Current profile

`GET /api/auth/me`

Requires `Authorization: Bearer <accessToken>`. The server verifies the JWT and derives the user ID from its signed `sub` claim. A client-supplied user ID is never used as authentication evidence.

## Finance spaces

All space routes require a valid bearer token.

### List spaces

`GET /api/spaces`

Returns only spaces where the authenticated user has an active membership, including that user's role.

### Create a space

`POST /api/spaces`

```json
{
  "name": "Finanzas familiares",
  "type": "FAMILY",
  "defaultCurrency": "COP"
}
```

The authenticated user becomes the initial `OWNER`. The owner ID is derived from the verified token, not from the request body.

## Web application configuration

The React client reads `VITE_API_URL` as the API base URL, including the `/api` prefix. If it is not set, local development uses `http://localhost:3000/api`.

Example for local development in `apps/web/.env.local`:

```dotenv
VITE_API_URL=http://localhost:3000/api
```

The web client supports account registration, login, listing the authenticated user's finance spaces, and displaying the recommendations endpoint. Its bearer token is held in browser session storage and is cleared when the session is closed or the user signs out. Configure the production API URL through the web hosting provider's build-time environment settings. The API allows browser origins listed in the comma-separated `CORS_ORIGIN` environment variable. Set this to the exact deployed web origin(s), without a trailing slash; the local default is `http://localhost:5173`.

## Environment

- `DATABASE_URL`: PostgreSQL connection string.
- `JWT_SECRET`: unique secret of at least 32 characters. Configure it in the deployment provider's secret environment settings; never commit a real value.
- `CORS_ORIGIN`: comma-separated allowlist of exact browser origins; defaults to `http://localhost:5173`.

## Accounts and balances

All account routes require a bearer token and membership in the specified finance space.

- `POST /api/spaces/:spaceId/accounts`: create an account.
- `GET /api/spaces/:spaceId/accounts`: list active accounts and their calculated balances.
- Account types: `CASH`, `BANK`, `SAVINGS`, `CREDIT`, `OTHER`.
- Monetary amounts are accepted as decimal strings and persisted using PostgreSQL `DECIMAL(19,4)`; calculations use Prisma Decimal, not JavaScript floating-point arithmetic.
- Opening balance defaults to zero. Account currency defaults to the finance space currency.

Example account request:

```json
{
  "name": "Cuenta principal",
  "type": "BANK",
  "currency": "COP",
  "openingBalance": "1250000.00"
}
```

## Categories

- `POST /api/spaces/:spaceId/categories`: create an income or expense category.
- `GET /api/spaces/:spaceId/categories`: list active categories in the space.
- Category names are unique per finance space and category type.
- Optional color uses the hexadecimal `#RRGGBB` format.

## Transactions

Transactions are scoped to an account and finance space:

- `POST /api/spaces/:spaceId/accounts/:accountId/transactions`: record an income or expense.
- `GET /api/spaces/:spaceId/accounts/:accountId/transactions`: list the latest 100 account transactions.

Example expense request:

```json
{
  "type": "EXPENSE",
  "amount": "24500.00",
  "categoryId": "00000000-0000-4000-8000-000000000000",
  "occurredAt": "2026-12-21T12:00:00.000Z",
  "description": "Compra de mercado"
}
```

The category, when supplied, must belong to the same space and match the transaction type. Transaction currency must match the account currency. Internal transfers use the dedicated `/api/spaces/:spaceId/transfers` endpoint described below and are not recorded as income or expenses.


## Internal transfers

Transfers are stored as one dedicated record, not as income/expense transactions. This preserves reporting semantics and makes the balance impact atomic: the source account is reduced and the destination account increased by the same amount.

- `POST /api/spaces/:spaceId/transfers`: create an internal transfer.
- `GET /api/spaces/:spaceId/transfers`: list the latest 100 transfers.

Example:

```json
{
  "fromAccountId": "00000000-0000-4000-8000-000000000001",
  "toAccountId": "00000000-0000-4000-8000-000000000002",
  "amount": "150000.00",
  "occurredAt": "2026-12-21T12:00:00.000Z",
  "description": "Traslado a ahorros"
}
```

Both accounts must be active, belong to the same space, and use the same currency. The amount must be positive. Every operation is authorized through the authenticated user's space membership.

## Budgets

- `POST /api/spaces/:spaceId/budgets`: create a budget.
- `GET /api/spaces/:spaceId/budgets`: list budgets in the space.
- Budgets require an active expense category in the same finance space, a positive decimal amount, and an end date later than the start date. Periods: `WEEKLY`, `MONTHLY`, `YEARLY`.
- Currency defaults to the finance space currency and can be overridden with a three-letter currency code.


## Budget execution

The budget listing includes calculated execution fields:

- `spent`: expense total for the budget category, matching currency and date range.
- `remaining`: budget amount minus the recorded expense total (may be negative when exceeded).
- `percentageUsed`: percentage consumed, rounded to two decimal places.
- `isExceeded`: whether recorded spending is greater than the budget amount.

The end date is inclusive. Expenses in another currency are not mixed into the budget total.

## Database migrations

The initial PostgreSQL migration is stored in `apps/api/prisma/migrations`. Configure `DATABASE_URL` before applying it:

- `npm run db:generate`: generate the Prisma client.
- `npm run db:migrate`: create/apply development migrations.
- `npm run db:deploy`: apply committed migrations in a deployment environment.
- `npm run db:studio`: open Prisma Studio.

Do not commit database credentials. Use environment variables or the hosting provider's secret manager.


## Financial reports

- `GET /api/spaces/:spaceId/reports/summary?from=2026-12-01&to=2026-12-31&currency=COP`
- Requires authenticated membership in the requested finance space.
- Dates are inclusive. Currency defaults to the finance space currency; only transactions recorded in the selected currency are included.
- Returns income, expenses, net balance, transaction count, and category totals with category colors and counts. Internal transfers are excluded from income/expense reporting.


## Smart alerts

- `GET /api/spaces/:spaceId/alerts`
- Optional query parameter: `currency=COP` (defaults to the finance space currency).
- Requires an authenticated member of the finance space.
- Returns alerts for active budgets in the current date range when spending reaches at least 80% of the limit.
- Severity is `warning` from 80% through 100%, and `critical` when spending exceeds the limit. Amounts and percentages are calculated with Prisma Decimal.
- This first version evaluates alerts when requested; it does not send push notifications or email.

## Automated tests

- `npm test`: runs API unit tests with Jest.
- GitHub Actions runs Prisma validation/client generation, workspace build, type-checking, and API unit tests on pushes and pull requests to `main`.


### Unusual spending detection

The alerts endpoint also compares expense totals by category across two consecutive 30-day windows. It reports a warning when the latest window is at least 50% higher than the previous window, and marks increases of 100% or more as critical. Categories without prior-period spending are excluded to avoid misleading percentage comparisons. This is a deterministic indicator, not a fraud finding or financial diagnosis.


## Financial recommendations

- `GET /api/spaces/:spaceId/recommendations`
- Optional query parameter: `currency=COP`; defaults to the finance space currency.
- Requires authenticated membership in the finance space.
- Evaluates the latest 30 days of recorded income and expenses and active budgets. Rules can highlight expenses exceeding income, positive cash flow, concentration in a single expense category (30% or more), and budget usage at or above 80%.
- Recommendations are explainable, deterministic budgeting observations. They do not move money, connect to banks, or constitute investment or financial advice.
