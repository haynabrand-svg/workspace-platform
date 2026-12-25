# Campus Flow — backup and restore runbook (pre-release draft)

Updated: 25 December 2026
Status: operational procedure draft; no backup or restore has been run against production.

## Scope and data dependencies

- PostgreSQL contains application records and uploaded file bytes (FileAsset.data is a BinaryField). A database backup therefore includes the file contents stored in that table.
- AI provider credentials are encrypted in the database. Recovery also depends on the matching encryption key being retained securely outside the database. Never place the key in a backup archive, issue, chat, or log.
- The frontend and backend deployment artifacts, environment configuration, signing keys, email credentials and AI encryption key are separate recovery dependencies. Store secrets only in an approved secret manager.
- Do not assume a database snapshot alone is a complete service recovery package.

## Decisions required before production

| Decision | Required owner decision |
|---|---|
| Recovery point objective (RPO) | Maximum acceptable data loss |
| Recovery time objective (RTO) | Maximum acceptable service interruption |
| Backup cadence | Based on RPO and write volume |
| Retention | Approved schedule and legal hold/deletion exceptions |
| Encryption | Encryption in transit and at rest; key ownership and rotation |
| Access | Named operators, least privilege, MFA, audit trail |
| Storage | Separate failure domain, private access, immutable/versioned copies |
| Restore authority | Named approver and incident escalation path |

Do not invent these values in configuration. Record approved values before launch.

## Backup procedure (operator runbook)

1. Confirm the target database, environment, backup destination and operator identity.
2. Confirm the destination is private, encrypted, access-controlled and outside the database's primary failure domain.
3. Use the approved PostgreSQL backup mechanism (for example, a consistent pg_dump custom-format backup or managed point-in-time recovery). Never copy a live database directory as a substitute for a database-aware backup.
4. Record timestamp, database/schema version, application commit, backup size, checksum and result. Do not record credentials or user content in logs.
5. Verify backup integrity using the database tooling's list/verification operation.
6. Apply retention and deletion rules approved by the data owner and legal/privacy reviewer.
7. Alert on missing, delayed, incomplete or unusually small backups.

## Restore drill (disposable environment only)

1. Obtain approval for a restore drill and create a disposable, isolated database with no production network access.
2. Restore a selected backup into that disposable database.
3. Deploy the matching application version and compatible migrations in the isolated environment.
4. Supply required secrets through the approved secret manager. Verify that the AI credential encryption key matches the restored ciphertext; do not print the key.
5. Verify authentication, representative user-owned records, Workspace membership boundaries, Notes/Pages, Projects/Tasks, Student Journey records, and file download/preview integrity.
6. Verify file byte counts and checksums for a sample of restored FileAsset rows.
7. Confirm no email, announcement, AI-provider, meeting or other external side effects can reach real users.
8. Record duration, errors, data checks, operator and corrective actions. Destroy the disposable environment and its data securely after sign-off.

## Incident restore

- Declare the incident and obtain the required approval.
- Preserve evidence and avoid overwriting the only known-good backup.
- Select a restore point consistent with the approved RPO and incident timeline.
- Restore into an isolated environment first when feasible; validate before cutover.
- Coordinate application version, migrations, signing keys and AI credential encryption key.
- Revoke exposed credentials and sessions where the incident requires it.
- Communicate user impact and any reportable breach through the approved incident process.

## Release gates

- [ ] RPO/RTO and retention formally approved.
- [ ] Backup automation, encryption and access controls verified.
- [ ] Restore drill passed on a disposable database.
- [ ] Binary file bytes and encrypted AI credentials successfully recovered.
- [ ] Alerting and operator ownership documented.
- [ ] Privacy/legal reviewer approves retention and deletion behavior.

No production backup, restore, infrastructure change or paid resource was created as part of this documentation work.
