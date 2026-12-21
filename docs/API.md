# API reference — foundation

The API is served by the NestJS application in `apps/api`. The global route prefix is `/api`.

## Health check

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

This endpoint confirms that the HTTP application is responding. It does not yet verify database connectivity or downstream dependencies.

## API conventions planned

- Resource-oriented REST routes.
- JSON request and response bodies.
- DTO validation at the API boundary.
- Consistent error response format.
- Authentication and finance-space authorization for protected routes.
- Versioning policy to be established before the first public API release.
