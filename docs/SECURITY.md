# Security baseline

FINOVA handles sensitive personal financial information. Security requirements are part of the design, not final polish.

- Hash passwords with a modern password-hashing algorithm; never store plaintext passwords.
- Keep secrets in environment variables or a secrets manager, never in Git.
- Validate external input on the server.
- Enforce workspace membership and role permissions for every protected resource.
- Apply least-privilege access to database credentials and AI providers.
- Avoid logging credentials, tokens, or full financial records.
- Use HTTPS in deployed environments and secure cookie settings where applicable.
- Rate-limit authentication and abuse-prone endpoints.
- Define retention, export, and deletion behavior for personal data.
- Test authorization boundaries, including cross-user workspace access.

## AI data handling
AI providers are optional processors, not sources of financial truth. Send only minimum necessary aggregated context, disclose provider use, and never send credentials or bank authentication data. Treat AI output as untrusted text; it must not trigger financial transactions.

## Initial scope
The first release uses manually entered records and controlled file imports. Direct bank-account connections are out of scope.
