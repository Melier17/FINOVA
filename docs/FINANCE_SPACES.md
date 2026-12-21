# Finance spaces — domain behavior

A finance space is the security boundary for personal and family financial data.

## Implemented service operations

- Create a personal or family space for an existing active user.
- Add the creator as the initial `OWNER` member in the same database transaction.
- List only spaces where the requested user has an active membership.
- Resolve a user's membership in a space.
- Require `OWNER` or `ADMIN` for management operations.
- Change a non-owner member's role without permitting ownership transfer through the generic role-change operation.

## Security contract

The service methods require a trusted user ID supplied by the future authentication layer. Controllers must obtain that ID from a verified session/token, never from a client-controlled user ID field.

All future account, category, transaction, and budget queries must include the target space ID and verify membership before reading or writing data. Related records (for example, an account and category attached to a transaction) must be checked to belong to that same space.

## Not yet exposed

No public create/list/member HTTP routes are enabled yet. The authentication module and authorization guard must be implemented first. This prevents unauthenticated clients from impersonating another user by submitting an arbitrary identifier.
