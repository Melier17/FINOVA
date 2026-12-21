# API reference — foundation

The API is served by the NestJS application in `apps/api`. The global route prefix is `/api`.

## Health checks

### Application liveness

- Method: `GET`
- Path: `/api/health`
- Authentication: not required
- Success response:

```json
{
  "status": "ok",
  "service": "finova-api"
}
```

This endpoint confirms that the HTTP application is responding. It intentionally does not depend on PostgreSQL.

### Database readiness

- Method: `GET`
- Path: `/api/health/ready`
- Authentication: not required
- Success response: `200` with `{"status":"ready","database":"connected"}`
- Failure response: `503` when PostgreSQL cannot answer a readiness query.

## Request validation

The global NestJS validation pipe transforms DTOs, strips no unknown properties silently, and rejects non-whitelisted fields. DTOs use class-validator decorators.

## Finance spaces

The initial domain service is implemented, but public finance-space HTTP routes are intentionally not exposed yet. Authentication must establish the user identity server-side before create/list/member operations can be safely exposed. Never accept a user ID from an untrusted request body as proof of identity.

## API conventions

- Resource-oriented REST routes.
- JSON request and response bodies.
- DTO validation at the API boundary.
- Consistent HTTP status codes and error responses.
- Authentication and finance-space authorization for protected routes.
- Versioning policy to be established before the first public API release.
