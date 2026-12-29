# Campus Flow — security control decisions

Updated: 25 December 2026
Status: decision register. No control is considered implemented solely because it appears here.

## Account email verification

| Decision | Options | Current safe position |
|---|---|---|
| Is verification required before account access? | Required before login; required before sensitive actions; optional | Not enforced. Do not silently lock existing users out. |
| When must an address be re-verified? | On every email change; only on first registration; on risk events | Require verification of the new address before using it for recovery or security notices. |
| Password recovery for an unverified address | Allow; block; alternate recovery | Must be decided with account recovery policy before enforcement. |
| Delivery unavailable | Retry, alternate channel, or pending state | Never mark an address verified if delivery/confirmation did not succeed. |

The current announcement-preference verification flow is not account-email verification. Do not reuse its opt-in flag as proof of account ownership.

## Multi-factor authentication

Proposed design baseline for review:
- Require MFA for staff/admin accounts before granting privileged administrative access.
- Offer MFA enrollment to all users, with recovery codes generated once and shown only at enrollment.
- Store TOTP secrets encrypted at rest; never return the secret after enrollment.
- Hash recovery codes at rest, rate-limit verification attempts, and rotate recovery codes after use.
- Require recent password confirmation before disabling MFA or regenerating recovery codes.
- Revoke other sessions after recovery or suspected compromise.
- Provide an accessible recovery process that does not depend solely on the lost factor.

This baseline is a proposal, not an implemented feature or approved policy. MFA remains unimplemented.

## Rate limiting and shared cache

- Current Django default cache is process-local memory unless configured otherwise. Scoped throttles therefore do not coordinate across multiple backend replicas.
- The account export endpoint is scoped to two requests per hour, but the same local-cache limitation applies.
- Before horizontal scaling, configure a shared cache backend with authentication, network isolation, TLS where supported, capacity/eviction monitoring and an outage policy.
- A database-backed cache is a possible no-new-service interim option, but requires explicit table provisioning, capacity assessment and performance testing. Do not switch production cache configuration without an approved migration/operations plan.
- Ensure throttling keys do not expose raw email addresses, passwords, JWTs or API keys.

## Session and refresh coordination

- Current frontend refresh single-flight coordination is in-process only.
- A multi-replica deployment needs shared coordination or a refresh-token design that safely handles concurrent rotation across replicas.
- Keep access tokens short-lived, revoke refresh tokens after password reset and suspected compromise, and avoid logging bearer tokens.
- Define maximum concurrent sessions, device/session management and session revocation UX before launch.

## AI credentials and data

- Provider API keys must remain encrypted at rest and excluded from account exports, logs, analytics and support views.
- Credential deletion must be part of account closure and provider-disconnect workflows.
- Custom endpoint requests must retain public-IP validation, DNS rebinding defenses, redirect blocking, TLS hostname validation, response-size caps and timeouts.
- Define per-user quotas, provider-specific timeout limits, budget alerts and data-retention notices before enabling broader AI access.

## Release gates

- [ ] Product owner approves account-email verification and recovery policy.
- [ ] MFA policy, recovery UX and administrator enforcement approved.
- [ ] Shared-cache topology and outage behavior approved before multiple replicas.
- [ ] Distributed refresh coordination tested if multiple frontend replicas are used.
- [ ] AI credential lifecycle, usage limits and provider privacy terms reviewed.
- [ ] Security review verifies implementation and regression tests.

No MFA, account-email verification, shared cache, or distributed session coordinator was enabled by this document.
