# FINOVA

**Intelligent Personal and Family Finance Management Platform**

FINOVA is a full-stack application for organizing personal and shared household finances. It is designed around clear financial records, permission-aware spaces, actionable analytics, and explainable intelligent assistance.

> Status: foundation in progress. Features are introduced incrementally and are not considered production-ready until implementation, tests, security review, and documentation are complete.

## Product goals

- Manage personal and family financial spaces without mixing their data.
- Record income, expenses, accounts, categories, and budgets.
- Understand spending through transparent calculations and reports.
- Receive configurable alerts based on budgets and observed patterns.
- Offer an optional AI layer that explains verified application insights.
- Provide authenticated web access to personal/family spaces and deterministic financial recommendations.

## Technology

| Layer | Stack |
|---|---|
| Web | React, TypeScript, Vite |
| API | NestJS, TypeScript, REST |
| Data | PostgreSQL, Prisma |
| Workspace | npm workspaces |
| Quality | Jest unit tests, Prisma validation, TypeScript checks, GitHub Actions |

## Repository layout

```text
apps/
  api/       NestJS backend
  web/       React frontend
packages/
  shared/    Shared TypeScript contracts
docs/        Architecture and product documentation
```

## Getting started

Requirements: Node.js 20 or newer and npm 10 or newer.

```bash
npm install
npm run dev:web
npm run dev:api
```

The API and web app are developed independently within the same npm workspace. Configure PostgreSQL and the required environment variables before starting the API. The web client defaults to `http://localhost:3000/api`; set `VITE_API_URL` in `apps/web/.env.local` when the API runs elsewhere. The API's `CORS_ORIGIN` must include the exact web origin.

## Project principles

1. Financial calculations must be deterministic and testable.
2. Every financial record belongs to a clearly defined owner or space.
3. Personal and family data must be isolated through server-side authorization.
4. AI is an explanatory layer, not the source of truth for balances or calculations.
5. No real banking credentials are collected in the initial release.
6. Secrets and personal financial data must never be committed to the repository.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Data model](docs/DATABASE.md)
- [Security](docs/SECURITY.md)
- [Roadmap](docs/ROADMAP.md)

## License

FINOVA is distributed under the MIT License. See [LICENSE](LICENSE).

---

Built by [Melier17](https://github.com/Melier17).
