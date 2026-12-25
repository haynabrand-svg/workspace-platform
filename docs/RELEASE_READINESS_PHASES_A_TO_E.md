# Campus Flow — execution tracker for release-readiness phases A–E

Updated: 25 December 2026
Branch: `audit/campus-flow-readiness`
Status: audit and implementation in progress; no release approval implied.

## Operating boundaries

- Work only on `audit/campus-flow-readiness`.
- Do not merge PR #3, deploy, change production data, or run manual QA against production.
- Do not create paid resources, Railway sandboxes, or additional environments.
- Treat destructive account closure, ownership transfer, retention and legal decisions as gated operations.
- Automated CI is not a substitute for isolated browser/device/end-to-end QA.

## Phase A — account data rights and lifecycle

### Verified current state
- Identity routes currently cover registration, login, refresh, blacklist and password reset. No account export or closure route is present.
- The account model is the configured Django auth model; app models reference `settings.AUTH_USER_MODEL`. The app model inventory is recorded in `ACCOUNT_DATA_LIFECYCLE_DESIGN.md`.
- FileAsset stores binary bytes in a PostgreSQL BinaryField. A personal export therefore needs explicit handling of binary attachments and strict archive-size limits.
- The app has no configured durable background queue in the inspected requirements/settings. Do not implement a fake asynchronous job with an in-process thread.
- Shared Boxes, Projects/Tasks, Boards, Designs, Ideas/comments and several protected attribution relations make blind user deletion unsafe.
- AI provider credentials are encrypted at rest; exports must never include decrypted keys.

### Implementation sequence
1. Complete the export field allowlist model by model, including Journey documents and shared-content ownership rules.
2. Implement a bounded, authenticated, owner-only export path with explicit re-authentication, archive-size cap, private delivery, no secrets, and cross-account tests. Prefer a synchronous bounded response until durable job/storage infrastructure exists; do not claim background processing.
3. Implement export of file bytes only after confirming each attachment is within the exporter's entitlement and archive limits.
4. Design and test closure impact assessment and ownership resolution separately.
5. Do not expose irreversible account closure until ownership transfer, retention/legal basis, backup behavior, and isolated destructive QA are approved.

### Current gate
**Implemented on the audit branch:** a read-only closure impact preview at `GET /api/v1/auth/closure/impact/` and `/account/closure-preview` reports only account-scoped aggregate counts and protected relationship blockers; it does not mutate data. A synchronous, password-confirmed, rate-limited ZIP export at `POST /api/v1/auth/export/`, with a frontend page at `/account/data-export`, an explicit record/field allowlist, owned file bytes, secret exclusion, aggregate JSON/file/archive limits, and API regression tests. The export is intentionally not a deletion operation. GitHub Actions run `51804722165` passed frontend lint/type/build and all 289 backend tests on code commit `e68032a80834d0668eaba714f17441236177707b`; later commits are documentation-only. This automated result does not replace isolated browser/device QA. **Still open:** a durable background export job for larger datasets, review of all export field allowlists, isolated end-to-end QA, shared-content ownership decisions, and account closure. Closure is blocked on ownership transfer, retention policy, and qualified legal review.

## Phase B — security and abuse resistance

Decision register: `docs/SECURITY_CONTROL_DECISIONS.md` records the outstanding account-email verification, MFA, shared-cache, refresh coordination and AI credential policy decisions. It is not implementation evidence.

### Verified current state
- Password reset and refresh-token revocation have regression tests.
- Email verification exists for product-update announcement preferences, not for the account's login email.
- MFA is not implemented.
- DRF throttling uses Django's default local-memory cache because no shared cache backend is configured. This is process-local and not sufficient for multi-replica abuse control.
- Frontend refresh-token single-flight coordination is process-local, not distributed across frontend replicas.

### Implementation sequence
1. Separate account-email verification from announcement opt-in; define whether unverified accounts may log in and how changing an email invalidates prior verification.
2. Add database-level case-insensitive email uniqueness only after a duplicate-data preflight and a safe resolution plan; application-only checks have a concurrency race.
3. Add a configurable shared cache backend and fail-safe deployment checks without silently requiring a paid service. Keep local-memory cache for local development only.
4. Revisit multi-replica refresh coordination. Document deployment topology and use a shared coordination primitive if multi-replica operation is required.
5. Evaluate MFA with recovery codes, rate limits, session invalidation and accessible recovery; do not add a partial MFA toggle that can lock users out.
6. Add security regression tests for email changes, verification expiry/replay, login policy, throttling and concurrent registration.

### Current gate
Email verification, MFA, database-level case-insensitive email uniqueness, and distributed throttling are not complete.

## Phase C — operational resilience

Operational draft: `docs/OPERATIONS_BACKUP_RESTORE_RUNBOOK.md`. It records the PostgreSQL/FileAsset and AI-key recovery dependencies, operator decisions, and a disposable-environment restore drill. It is not evidence that backups or restore drills have been performed.

### Verified current state
- Uploaded file bytes are stored in PostgreSQL BinaryField, not a dedicated object store.
- No verified backup/restore runbook or tested restore evidence is present in the inspected branch documentation.
- No isolated staging environment is available within the current no-cost/no-new-environment constraints.
- Bulk announcements remain disabled until email delivery is configured and explicitly enabled.

### Implementation sequence
1. Document database backup frequency, encryption, retention, recovery objectives, and restore ownership.
2. Create a restore drill checklist that can be run against a disposable local/test database; never use production for experiments.
3. Add explicit file-storage quota, maximum aggregate archive size, and storage growth monitoring.
4. Define email delivery health, retries, bounce/failure handling, and safe operational alerts before enabling bulk email.
5. Define AI request quotas, per-provider failure handling, timeout ceilings and safe usage telemetry; never log prompt secrets or API keys.
6. Add performance baselines for core API queries and large-file paths.
7. Evaluate object storage only when a free/approved provider and migration/backup plan are available; do not provision paid infrastructure.

### Current gate
Backup/restore evidence, storage growth/quotas, email delivery operations and production performance baselines remain open.

## Phase D — functional, accessibility and device QA

### Automated checks already available
- Audit CI runs frontend ESLint, TypeScript and production build.
- Backend CI checks Django configuration, migration consistency and backend tests.
- Existing regression coverage includes permissions, cross-account isolation, malformed requests, token lifecycle and file/audio reference preservation.

### Required additional coverage
1. Complete user journeys: registration, login, password reset, session expiry, profile setup and account recovery.
2. Multi-user Workspace matrix: owner/admin/member, demotion/removal, invitations, shared Boxes, Notes, Projects, Tasks, Files, Boards and Ideas.
3. Module journeys: Notes/Pages, Files, Projects, Study, Student Journey, feedback, AI integrations and Design Studio.
4. Responsive checks: small mobile, tablet and desktop, including keyboard-only navigation and screen-reader labels.
5. Accessibility checks: focus order, contrast, error announcements, reduced motion, form labels and touch targets.
6. Browser-based end-to-end tests against an isolated test environment, not production.
7. Destructive lifecycle QA only after a dedicated disposable database and recoverable backups are available.

### Current gate
CI is useful evidence but is not browser/device/end-to-end acceptance. Isolated staging QA remains outstanding.

## Phase E — legal, privacy and launch governance

Review checklist: `docs/PRIVACY_LAUNCH_REVIEW.md`. It is preparation material only; qualified review and documented sign-off remain mandatory.

### Required review
1. Publish and version terms, privacy notice, cookie/storage disclosures and contact/complaint route.
2. Document purposes, data categories, lawful basis, retention periods, deletion exceptions and processor/subprocessor list.
3. Review student and potentially minor users: age-appropriate notice, guardian/consent requirements where applicable, minimization and safeguards. Do not infer legal compliance from a registration checkbox.
4. Review international data transfers, hosting region, AI-provider processing, provider terms and retention settings.
5. Review AI custom endpoints and user-provided provider credentials for security, privacy, abuse and data leakage.
6. Define incident response, breach escalation, access logging, support access and data-subject request handling.
7. Obtain qualified privacy/legal review for applicable Senegalese law and any other jurisdictions served.
8. Complete an independent security review before public launch.

### Current gate
No legal approval or privacy compliance certification is claimed. Phase E requires qualified review and documented decisions; engineering changes alone cannot complete it.

## Release decision

The phases are not considered complete merely because this tracker exists. Each item must be backed by code, tests, operational evidence or an explicit approved policy. A public launch remains blocked until the critical Phase A–E gates are resolved. PR #3 remains open and unmerged; no deployment or production changes are authorized by this work.
