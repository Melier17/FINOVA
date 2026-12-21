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

Returns the same access-token and profile structure. Invalid credentials receive a generic `401` response.

### Current profile

`GET /api/auth/me`

Requires `Authorization: Bearer <accessToken>`. The server verifies the JWT and derives the user ID from its signed `sub` claim. A client-supplied user ID is never used as authentication evidence.

## Environment

- `DATABASE_URL`: PostgreSQL connection string.
- `JWT_SECRET`: unique secret of at least 32 characters. Configure it in the deployment provider's secret environment settings; never commit a real value.

## Finance spaces

The finance-space service implements membership-scoped listing and role checks. Public space-management routes remain disabled until their controllers are connected to the verified authentication guard.
