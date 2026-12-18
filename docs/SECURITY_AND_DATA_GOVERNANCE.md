# Security and Data Governance

## 1. Security objective

Protect account access, personal information, shared resources and connected-provider credentials. Security is a system-wide responsibility, not a frontend feature.

## 2. Core principles

- Deny by default.
- Enforce authorization on the server for every protected operation.
- Keep Personal Space separate from shared Workspaces.
- Separate ownership, authorship and access.
- Minimize stored data and collected telemetry.
- Never expose passwords, tokens or secrets in logs or client code.
- Confirm destructive or externally visible actions.
- Make access revocable and auditable.

## 3. Authentication and sessions

Prototype implementation: Django accounts use password hashing, 15-minute access tokens, 7-day rotating refresh tokens and HttpOnly frontend cookies. Registration and login endpoints have scoped throttles (5/hour and 10/minute). Email verification, password recovery and MFA are not yet implemented. The default DEBUG setting is now false when unset; production security headers include HSTS, frame denial, content-type protection and a same-origin referrer policy. The throttle cache and proxy-aware client IP behavior still require a multi-instance production review.

The implementation should support secure password handling and may add supported identity providers later.

Requirements:
- Use a well-maintained authentication framework.
- Store passwords only as secure password hashes.
- Protect sessions and refresh credentials.
- Provide account recovery without revealing whether arbitrary email addresses exist.
- Support session revocation and sign-out.
- Add optional multi-factor authentication when the account system is ready.
- Rate-limit login and recovery endpoints.

## 4. Authorization

Every operation must evaluate the current user's access to the exact target resource.

Checks must include the relevant ownership scope, Workspace membership, role, explicit grants and parent-resource restrictions.

Do not rely on:
- Hidden buttons.
- Client-side route guards alone.
- Unpredictable identifiers as a substitute for access control.
- A Workspace role as universal access to every private resource.

Test both allowed and denied paths, including attempts to access another user's resources by changing identifiers.

## 5. File security

- Validate file size, type and upload constraints on the server.
- Treat filenames and MIME types as untrusted input.
- Store internal objects outside executable application paths.
- Use short-lived authorized download links or controlled streaming.
- Scan or quarantine uploads where the deployment's threat model requires it.
- Avoid exposing storage bucket credentials.
- Respect external provider permissions and token revocation.
- Do not delete external originals when removing local references.

## 6. Data protection

- Use HTTPS for deployed environments.
- Encrypt sensitive data at rest where supported by the chosen infrastructure.
- Protect provider tokens and other secrets with a dedicated secret-management mechanism.
- Restrict production database access.
- Separate development, test and production credentials.
- Do not place real user data in test fixtures or public issue reports.

## 7. Audit and activity

Keep ordinary activity feeds separate from security audit records.

Audit records should capture appropriate security-relevant actions, actor, target, timestamp and outcome, without unnecessarily recording sensitive content. Access to audit records must itself be restricted.

## 8. Privacy and lifecycle

Users should be able to understand, export and manage their data.

Define retention periods for:
- Active records.
- Soft-deleted records.
- File versions and backups.
- Security logs.
- Connected-provider credentials.
- Notifications and activity history.

Deletion workflows must distinguish personal resources from collective Workspace resources. Removing a member must revoke their access without silently deleting shared work.

## 9. External integrations

- Request only necessary scopes.
- Explain what access is being granted.
- Store tokens securely.
- Allow users to disconnect providers and revoke local credentials.
- Handle expired or revoked tokens gracefully.
- Do not bypass provider-side permissions.
- Avoid copying external content unless the user explicitly initiates an import or sync feature.

## 10. Operational security

- Keep dependencies updated.
- Review security advisories.
- Use environment variables or a secret manager for credentials.
- Enable database backups and test restoration.
- Monitor errors and suspicious access patterns.
- Limit administrative access.
- Document incident response and credential rotation.

## 11. MVP security gates

Before public use, verify:
- Cross-user and cross-Workspace access tests.
- Permission checks on every file and resource endpoint.
- Secure upload and download behavior.
- Session expiration and revocation.
- Input validation and rate limits on sensitive endpoints.
- Backup restoration procedure.
- No secrets committed to the repository.

This document is a product engineering baseline, not a legal compliance certification. Applicable privacy and data-protection obligations must be assessed for the jurisdictions and customers served.


## 12. Product announcement safeguards

The prototype stores release announcements as administrator-only drafts. There is intentionally no sending endpoint. Before non-essential product updates can be delivered, implement verified email ownership, explicit opt-in preferences, unsubscribe handling, a configured sender, queued delivery, idempotency, retry limits and restricted delivery/audit records. Never expose recipient lists or infer consent from account registration.
