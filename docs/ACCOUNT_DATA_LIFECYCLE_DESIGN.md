# Account data export and deletion — implementation design

Status: design specification plus partial implementation. The audit branch now includes a bounded account export endpoint and a read-only closure impact preview; no irreversible account-closure endpoint or durable export job is implemented.

## Implementation status (25 December 2026)

- `POST /api/v1/auth/export/` and `/account/data-export` provide a password-confirmed, bounded ZIP export using explicit field allowlists, owned file bytes, secret exclusion and API tests.
- `GET /api/v1/auth/closure/impact/` and `/account/closure-preview` provide aggregate counts and protected-relation blockers only. They do not transfer, anonymize or delete anything.
- The export currently runs synchronously, has no durable background job, and is capped. The export field allowlist still requires manual product/privacy review and isolated end-to-end QA.
- Account closure remains unimplemented and blocked on ownership transfer, retention/legal decisions, backup behavior and destructive testing in an isolated environment.

## Goals

Provide each account holder with:
- a portable export of their own personal data;
- a predictable account-closure process;
- clear handling of material they created in shared Workspaces;
- confirmation of what is deleted, retained, anonymized, or transferred.

The implementation must never use an unreviewed cascade delete as the account-deletion workflow.

## Non-negotiable privacy and safety rules

1. Require a recent re-authentication before export generation or account closure.
2. Require an explicit confirmation step for irreversible closure, with a clear summary of shared-content consequences.
3. Never include another person's private content, credentials, API keys, session/refresh tokens, password hashes, invitation token digests, or other secrets in an export.
4. Never expose decrypted AI provider keys in exports. Remove or revoke stored credentials during closure using the existing secret lifecycle.
5. Keep export files private to the requesting account, short-lived, non-indexable, and automatically expire them. Do not put personal exports in a shared Workspace.
6. Make operations idempotent and auditable without logging exported content or secrets.
7. A failure must not leave an account half-deleted without a recoverable status or clear retry path.
8. Do not promise immediate erasure where legal retention, backups, or shared-content ownership require a documented retention period. Obtain legal review for retention rules before launch.

## Export scope

Include only records the authenticated account is entitled to export:
- account profile fields and user-controlled preferences/consents;
- personal Boxes and their Notes/Pages;
- personal Projects and Tasks;
- personal file metadata and file bytes;
- Study records;
- Student Journey profile, saved opportunities, applications, and user-uploaded documents;
- feedback submissions authored by the account;
- AI usage metadata and provider-connection metadata that can be safely disclosed without revealing secrets.

For shared Workspace records:
- include the user's own contributions and authored content where access and privacy rules permit;
- do not include other members' private data or unrelated shared content;
- include enough metadata to identify the Workspace and the user's role, but do not export invitation secrets or private member information;
- document any shared content that will remain with the Workspace after account closure.

Export format:
- one ZIP archive containing a machine-readable JSON manifest and structured JSON files;
- original uploaded file bytes in a clearly indexed directory;
- a README describing schemas, timestamps/time zones, omissions, and shared-content handling;
- stable export version and generated-at timestamp.

Before implementation, map every model and relation to an explicit export rule. Do not infer export scope from ORM reverse relations.

## Account closure workflow

Use a staged lifecycle rather than deleting the User row immediately.

### Phase 1 — request and verification
- Verify current password or an equivalent recent authentication challenge.
- Create a closure request with status, requested_at, confirmation expiry, and a random single-use confirmation token stored only as a digest.
- Send a confirmation message only if the account has a verified email address; otherwise require an in-session confirmation flow with recent re-authentication.
- Do not reveal whether another account exists through unauthenticated confirmation endpoints.

### Phase 2 — impact assessment and ownership decisions
Before final confirmation, generate a server-side impact summary:
- Workspaces created by the account;
- shared Boxes, Projects, Tasks, Boards, Design Documents, Ideas, and comments authored or owned by the account;
- shared files and voice recordings still referenced by Notes, Boxes, or Projects;
- invitations and announcements created by the account;
- feedback replies or other records protected by foreign keys.

For each shared resource, apply an explicit policy:
- transfer ownership to a Workspace owner/admin selected by the Workspace, or
- retain the resource under a durable Workspace-owned identity where the schema supports that model, or
- ask the Workspace owner/admin to resolve ownership before closure.

Never silently delete content that other members still use. Never silently transfer private personal content to another member.

If a Workspace has no eligible successor, block final closure for that Workspace and explain the required resolution. Do not invent a default successor.

### Phase 3 — finalization
In a controlled transaction and/or resumable background job:
- revoke active sessions and refresh tokens;
- revoke or delete AI provider credentials and other account-scoped secrets;
- remove personal-only content selected for deletion;
- detach shared resources only after ownership and reference checks pass;
- anonymize attribution only where product policy and legal review explicitly permit it;
- preserve records that must remain for legitimate operational or legal reasons, with documented basis and retention deadline;
- mark the account closed and prevent further authentication.

The implementation must explicitly account for known relation behaviors:
- CASCADE relations can erase shared Boxes, Projects/Tasks, Boards, Design Documents, Ideas, and comments;
- PROTECT relations can block deletion for Workspace.created_by, WorkspaceInvitation.created_by, ReleaseAnnouncement.created_by, and FeedbackReply.sender;
- SET_NULL relations can detach references, including Notes.audio_file and task assignees;
- FileAsset bytes must not be removed while any Note, Box, Project, or other durable reference still uses them.

Do not change foreign-key on_delete policies as a shortcut without a separate migration and data-retention review.

## Suggested API contract (not implemented)

- `POST /api/v1/account/export/`: create an export job after recent re-authentication.
- `GET /api/v1/account/export/{job_id}/`: return status and a short-lived download URL only to the owner.
- `POST /api/v1/account/closure/`: create a closure request and return an impact summary.
- `POST /api/v1/account/closure/{request_id}/confirm/`: confirm with a single-use token or in-session challenge.
- `GET /api/v1/account/closure/{request_id}/`: return progress and any blocking ownership decisions.

Exact routes may change to match existing API conventions. All endpoints must be authenticated except a narrowly scoped confirmation route that uses a hashed, expiring, single-use token.

## Data model and operational requirements

- Use explicit export and closure job models with UUID identifiers, status, timestamps, retry count, and safe error codes.
- Use a transactional outbox or equivalent durable queue for long-running work; do not rely on an in-process background thread.
- Make each cleanup step idempotent and record completion before proceeding.
- Store export archives outside public/static paths; use private object storage or an authenticated streaming endpoint.
- Apply strict archive size limits, access checks, short download expiry, and deletion after expiry.
- Rate-limit requests per account and prevent parallel duplicate closure jobs.
- Ensure logs contain identifiers and state transitions only, never archive contents, tokens, passwords, or API keys.
- Provide a support/admin recovery procedure for failed jobs without exposing personal content to staff unnecessarily.

## Required test coverage

### Export
- authenticated owner can create and download their export;
- another account cannot inspect or download the job;
- archive excludes other users' private records and all secrets;
- shared content follows the explicit inclusion rules;
- uploaded bytes are present and checksum/size metadata matches;
- expired archives cannot be downloaded;
- retries do not duplicate or corrupt archive contents.

### Closure
- recent re-authentication and explicit confirmation are required;
- confirmation tokens are single-use, expiring, and stored as digests;
- sessions and refresh tokens are revoked;
- private content is removed according to policy;
- shared resources survive and retain valid ownership;
- protected relations and orphaned shared resources block closure with actionable explanations;
- shared FileAssets remain while any Note, Box, or Project references them;
- partial failures resume safely and do not allow login after closure has finalized;
- repeated requests are idempotent and cannot trigger duplicate destructive work.

## Release gates

Do not enable account closure or export in production until:
- the model-by-model data inventory is complete;
- ownership-transfer policy is approved;
- retention and erasure rules receive legal/privacy review, especially for student and potentially minor users;
- export archive access and expiry are tested;
- all destructive paths pass isolated staging QA;
- backup and restore procedures are verified.

## Current implementation status

This document records a safe implementation plan only. The account export and account closure APIs, UI, background jobs, ownership-transfer workflow, and automated tests remain unimplemented.

## Model-by-model inventory (audit branch review, 25 Dec 2026)

The application references `settings.AUTH_USER_MODEL`; no separate custom user model was found in the reviewed app model files. The following inventory is based on the current Django model definitions. It is a code-level relation map, not a final legal retention decision.

| App / model | User relationship and deletion behavior | Export / closure treatment to implement |
|---|---|---|
| Identity user (configured auth model) | Referenced by the models below; Django auth/session token tables also exist outside these app models. | Export only safe profile/account fields; never export password hashes or token material. Closure must revoke outstanding refresh tokens before account deactivation/removal. |
| Workspaces: `Workspace` | `created_by` uses `PROTECT`; memberships cascade from Workspace and User. | Include user's membership/role metadata. A creator cannot be deleted until each owned Workspace has a successor/ownership policy; never cascade-delete a Workspace just because its creator closes an account. |
| Workspaces: `WorkspaceInvitation` | `created_by` uses `PROTECT`; `accepted_by` uses `SET_NULL`; Workspace relation cascades. | Revoke pending invitations created by the account; export no token digest. Preserve accepted-invitation history only under an approved retention rule. |
| Workspaces: `StudioBoard`, `DesignDocument` | `owner` and `workspace` use `CASCADE`. | Personal boards/documents are exportable and removable. Shared boards/documents must be transferred to a Workspace-owned durable identity or successor before closure; otherwise block closure. |
| Boxes: `Box` | `owner` and optional `workspace` use `CASCADE`. | Personal Boxes can be exported and deleted. Shared Boxes must survive closure through ownership transfer or Workspace-owned identity; associated Notes/Pages/files need coordinated treatment. |
| Notes: `Note` | `owner` uses `CASCADE`; `box` and `audio_file` use `SET_NULL`. | Export own content and audio bytes where entitled. Shared Notes must not disappear with their author. Resolve audio references before deleting FileAssets; preserve shared audio used by other records. |
| Pages: `Page` | `owner` uses `CASCADE`; `box` uses `SET_NULL`. | Personal Pages export/delete; shared Pages require preservation/transfer policy and must not be lost through author cascade. |
| Projects: `Project`, `Task` | Project `owner` and optional `workspace` use `CASCADE`; Tasks cascade from Project and parent Task; `assignee` uses `SET_NULL`. | Personal Projects/Tasks export/delete. Shared Projects and Tasks must survive via transfer or Workspace ownership; reassign or clear assignee references under a documented policy. |
| Files: `FileFolder`, `FileAsset` | Both `owner` relations use `CASCADE`; FileAsset folder/Box/Project use `SET_NULL`; folder children cascade. FileAsset stores bytes in a BinaryField. | Export file bytes plus metadata. Delete only after checking Note audio, Box, Project and all other references. Shared assets need ownership transfer or a durable Workspace owner; never orphan or silently detach them. |
| Ideas: `Idea`, `IdeaComment` | Idea `author` and comment `author` use `CASCADE`; Workspace and comment-to-Idea cascade; decision actor uses `SET_NULL`. | Shared idea threads/comments are team history. Preserve them under an approved attribution/anonymization policy; do not let author closure erase the thread. |
| Journey: `StudentProfile`, `SavedOpportunity`, `Application`, `StudentDocument` | Personal owner/user relations use `CASCADE`; Application to Opportunity uses `PROTECT`; StudentDocument to Application uses `SET_NULL`. Opportunity curator uses `SET_NULL`. | Export profile, saved opportunities, applications, notes and drafts/documents. Remove personal journey records on closure, subject to approved retention. Never delete catalogue Opportunities to close a student account. |
| Study: `Course`, `StudyItem`, `WeeklyStudyGoal` | User-owned records use `CASCADE`; StudyItem course uses `SET_NULL`. | Export all personal study records; delete them on closure, preserving no course content in another user's account. |
| Meetings: `MeetingRoom`, `MeetingInvitation` | Room owner, invitation creator, and room relation use `CASCADE`. | Export user-owned room metadata only if useful; revoke invitations and close/delete rooms at closure. Never export token hashes. |
| Feedback: `FeedbackSubmission`, `FeedbackReply` | Submission owner and reply-to-submission use `CASCADE`; reply `sender` uses `PROTECT`. | Export the user's submissions and permitted replies. Protect staff-authored replies/history through anonymization or a retained service identity; resolve PROTECT before closure. |
| AI: `ProviderCredential`, `AIUsageRecord` | User relations use `CASCADE`; credential stores encrypted API key and key hint. | Export safe provider/model metadata and usage counts only. Never export ciphertext or plaintext keys. Revoke/delete credentials and remove key material during closure. |
| Announcements: `AnnouncementPreference`, `ReleaseAnnouncement` | Preference owner uses `CASCADE`; announcement creator uses `PROTECT`. | Export user's opt-in/verification preferences but no nonce. Resolve creator references through a service identity or approved attribution policy before closure. |
| Core: `ActivityEvent`, `UserPreference` | Both owner relations use `CASCADE`; preferences contain arbitrary JSON. | Export user preferences after schema-aware secret filtering. Export activity only where useful and safe; do not blindly export URLs/titles that may expose other users' shared records. |
 
### Important inventory findings

- User deletion can cascade through shared records even when the Workspace itself remains. This affects Boxes, Notes, Pages, Projects/Tasks, Files, Boards, Design Documents, Ideas and comments.
- `PROTECT` blockers include Workspace creator, Workspace invitation creator, ReleaseAnnouncement creator and FeedbackReply sender. Closure needs explicit resolution before any user-row deletion.
- The inventory above must be reconciled with every installed app/model and every auth/session table before implementation. The current list is not a substitute for a runtime model-registry audit or production data inspection.
- The `UserPreference.value` JSON field is arbitrary application data; export filtering must be explicit and must not assume it never contains credentials or personal information.
- Shared-content ownership transfer is a prerequisite to deletion, not an optional cleanup step.
