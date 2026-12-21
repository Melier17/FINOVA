# Architecture

## Architectural style
FINOVA starts as a modular monorepo. The web client and API are separate deployable applications; shared TypeScript contracts live in a small workspace package.

## Applications
- `apps/web`: React single-page application built with Vite.
- `apps/api`: NestJS REST API. The API owns validation, authorization, business rules, and persistence.
- `packages/shared`: stable contracts and constants safe to share between client and server.

## Backend boundaries
The API will be organized by business capability: identity, users, finance spaces, memberships, accounts, categories, transactions, budgets, analytics, alerts, reports, and AI insights. Modules communicate through explicit service interfaces.

## Request lifecycle
1. The client sends a request to the API.
2. The API validates input and resolves the acting user.
3. Authorization verifies access to the personal or family space.
4. Domain services perform deterministic business operations.
5. Persistence stores the result and the API returns a minimal response.

## Intelligent features
Deterministic calculations and alert thresholds remain in FINOVA domain services. An external AI provider may receive only minimum authorized, aggregated context to explain an insight. AI is never required for core financial calculations.
