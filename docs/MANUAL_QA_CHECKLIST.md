# Campus Flow — Manual QA checklist

This checklist is for a **non-production staging environment** using synthetic accounts and synthetic data only.

## Safety rules

- Do not run destructive tests against production.
- Do not use real student records, identity documents, personal email addresses, or real passwords.
- Do not reuse production database credentials or production storage.
- Create disposable test accounts with addresses on a controlled test domain.
- Record the environment, commit SHA, browser/device, result, and evidence for each test.
- A test is PASS only when the observed behavior matches the expected result; otherwise mark FAIL or BLOCKED.

## Test accounts and fixtures

Create these accounts only in staging:

- **Owner A** — owns Workspace A and can manage Workspace settings.
- **Admin A** — administrator in Workspace A.
- **Member A** — ordinary member in Workspace A.
- **Owner B** — owns Workspace B.
- **Member B** — ordinary member in Workspace B.
- **Student A / Student B** — independent student accounts for Student Journey privacy checks.
- **Visitor** — logged-out browser session.

Use synthetic names, projects, notes, files, applications, and opportunities. Keep each Workspace's fixtures distinct.

## 1. Account lifecycle

- [ ] Register with valid synthetic details and explicit terms/privacy consent.
- [ ] Attempt registration without consent; verify the account is not created.
- [ ] Attempt duplicate registration; verify the response does not disclose whether an email is registered.
- [ ] Sign in with valid credentials.
- [ ] Sign in with an incorrect password; verify a generic failure response.
- [ ] Trigger password recovery for an existing and a non-existing address; verify equivalent generic responses.
- [ ] Use a valid recovery link once; verify password changes and the token cannot be reused.
- [ ] Sign out; verify authenticated pages and protected APIs reject the session.
- [ ] Verify users can request an export of their own personal data and cannot export another account's data.
- [ ] Mark all irreversible account-closure/deletion scenarios BLOCKED until a reviewed closure API, ownership-transfer workflow, retention policy and isolated destructive test environment exist. The current closure page is preview-only.
- [ ] After those gates are approved and implemented, verify account deletion requires appropriate confirmation, revokes active sessions, and follows the documented retention/deletion policy for associated personal data.
- [ ] Before deleting a Workspace creator, transfer Workspace ownership to an active surviving owner/admin or apply the approved preservation/anonymization path; verify no `PROTECT` relation blocks the request.
- [ ] Delete a synthetic member who authored shared Boxes, Projects/Tasks, Studio Boards, Design Documents, Ideas/comments, shared Notes/Pages and audio; verify surviving Workspace members retain the shared records and referenced file bytes according to the approved policy.
- [ ] Verify private personal records and files are deleted, shared records are transferred or pseudonymized as approved, pending invitations and sessions are revoked, and no other member's records are removed.
- [ ] Verify deletion handles `WorkspaceInvitation.created_by`, `ReleaseAnnouncement.created_by`, and `FeedbackReply.sender` references without silently retaining unnecessary personal data.
- [ ] Verify export includes the requesting user's personal profile, preferences, consent, study/journey records and files, excludes other users' data, and never contains API keys, password hashes, tokens or other secrets.
- [ ] Let the access token expire, then load the home dashboard; verify the `POST /api/auth/refresh` Route Handler rotates the tokens, the response updates HttpOnly cookies, and dashboard data appears after the route refresh.
- [ ] Repeat the expired-access-token test on the staff control room; verify the session is renewed without exposing staff data to a non-staff account.
- [ ] Trigger several overlapping authenticated Route Handler requests with the same expired access/refresh cookie pair; verify same-process refresh deduplication returns one rotated token pair and no response clears the renewed cookies.
- [ ] Trigger slightly staggered requests carrying the previous refresh cookie within the 30-second reuse window; verify they receive the same replacement token pair rather than invalidating the session.
- [ ] Test an invalid or revoked refresh token; verify both auth cookies are cleared and the user is returned to the login/public state.
- [ ] Simulate a temporary auth-backend/network failure during refresh; verify cookies are not cleared and the page offers a retry instead of silently logging the user out.
- [ ] If the frontend is ever run with multiple replicas, repeat concurrent-refresh tests across separate instances; process-local deduplication is not sufficient for that topology.
- [ ] Verify cookies are HttpOnly and use the expected SameSite/Secure settings for the staging transport.
- [ ] Exercise rate limits for login and registration without creating excessive traffic.

## 2. Workspace membership and invitations

- [ ] Owner A invites a new synthetic member; accept the invitation and confirm membership.
- [ ] Reject an expired, malformed, or already-used invitation.
- [ ] Admin A invites a member, then is demoted or removed; verify their pending invitations are revoked.
- [ ] Member A cannot change owner/admin-only Workspace settings.
- [ ] Remove Member A; verify access to Workspace A resources is revoked immediately.
- [ ] Verify an account from Workspace B cannot discover Workspace A resources.

## 3. Shared content and role boundaries

- [ ] Owner A and Admin A can create, edit, move, and delete shared Boxes and Projects.
- [ ] Member A can create a shared Box and view it, but cannot edit or delete it unless promoted to owner/admin; verify `can_manage` is false for the member and true for the owner/admin.
- [ ] Member A can perform only the operations permitted by the Workspace settings.
- [ ] Attempt to move a Box or Project from Workspace A to Workspace B; verify rejection.
- [ ] Attempt to move a shared Box or Project into a personal area; verify rejection.
- [ ] Verify a personal file owner can intentionally attach a personal file to a shared resource.
- [ ] Verify an already-shared file cannot be transferred to another Workspace or detached into a private area.
- [ ] Verify an ordinary member cannot delete another member's Note or Page.
- [ ] Verify the author and Workspace owner/admin can delete the Note or Page.
- [ ] Verify an ordinary collaborator cannot move another author's Page to a different Box.
- [ ] Verify Note audio privacy follows the author's selected private/shared setting.
- [ ] Verify deleting/replacing one note's audio does not remove an audio asset still referenced by another note.
- [ ] Verify a removed member loses access to shared Design Studio documents, including documents they originally created.
- [ ] Verify shared Studio Board membership filtering after a member is removed.

## 4. Tasks and collaboration

- [ ] With member task management disabled, Member A cannot create, edit, assign, or delete shared tasks.
- [ ] Owner A enables member task management; Member A can perform the configured operations.
- [ ] Owner A/Admin A retain task-management rights in either setting.
- [ ] Attempt to assign a task to a non-member; verify rejection.
- [ ] Attempt to move a task between personal/shared scope or between Workspaces; verify rejection.
- [ ] Attempt to attach a subtask to a parent in a different Project; verify rejection.
- [ ] Verify personal task assignments remain owner-only.
- [ ] Convert an accepted idea into a task; verify the same Workspace permission checks apply.

## 5. Files and uploads

- [ ] Upload, preview, download, rename, and delete a synthetic file as its owner.
- [ ] Verify ordinary members cannot delete files they do not manage.
- [ ] Verify download URLs resolve to the canonical API route and require the correct authorization.
- [ ] Attempt to access another user's private file by changing its identifier; verify denial.
- [ ] Upload a file just below and just above the documented 5 MB Student Journey document limit; verify expected behavior.
- [ ] Verify invalid file types and malformed upload requests fail safely.
- [ ] Verify direct deletion of a file still referenced by one or more voice notes is refused with a clear explanation; detach it from all notes first, then delete it.
- [ ] Verify deleting a file does not break another note or record that still references its asset.
- [ ] Verify removing/replacing a Note's audio preserves the underlying FileAsset when it is also linked to a Box or Project.

## 6. Account data export

- [ ] Authenticated user with the correct password can download their own account export ZIP from `/account/data-export`.
- [ ] Incorrect password and unauthenticated requests are rejected without returning any archive.
- [ ] Export includes only the requesting user's allowlisted records and owned file bytes.
- [ ] Confirm no other user's private Notes, Boxes, documents, profile, or files appear in the archive.
- [ ] Confirm passwords, JWT/session tokens, encrypted/decrypted provider keys, key hints, invitation token digests, and arbitrary preference JSON are absent.
- [ ] Confirm ZIP member paths cannot be manipulated by uploaded filenames.
- [ ] Confirm aggregate JSON, file-byte, and final archive size limits return a controlled 413 response.
- [ ] Confirm response uses private/no-store caching headers and export rate limits apply.
- [ ] Verify `/account/data-export` is reachable from the dashboard shortcut and account preferences page.
- [ ] Confirm the UI shows accessible success/error feedback and downloads the ZIP on mobile and desktop browsers.
- [ ] Confirm export does not mutate or delete source records.
- [ ] Repeat with a user who has shared content and verify the export includes only content they own/authored, not other members' private content.

- [ ] Verify `/account/closure-preview` displays only the authenticated account's aggregate counts and protected relationship blockers.
- [ ] Verify the preview clearly states closure is unavailable and does not mutate, transfer, anonymize or delete any records.
- [ ] Verify unauthenticated access is rejected and one user's counts cannot include another user's records.

## 7. Student Journey privacy and validation

- [ ] Student A creates and edits their own profile, opportunities, documents, and applications.
- [ ] Student B cannot list, read, update, or delete Student A's records by guessing identifiers.
- [ ] Student B cannot attach Student A's document to Student B's application (or vice versa).
- [ ] Verify profile list fields reject non-text values, excessive item counts, and excessive combined text.
- [ ] Verify negative budgets/grades and grades above the declared scale are rejected.
- [ ] Verify partial profile updates preserve supported legacy behavior.
- [ ] Verify opportunity eligibility with matching nationality/host country, non-matching nationality, and missing country data.
- [ ] Verify stale or unverified opportunities are marked for review rather than presented as confirmed.
- [ ] Verify score explanations and missing-information blockers are visible.
- [ ] Verify imported/generated document content above the 100,000-character cap is rejected safely.

## 8. AI, feedback, announcements, and meetings

- [ ] Submit malformed JSON and unexpected data types to AI verify/assist endpoints; verify controlled 400 responses.
- [ ] Configure a test AI provider only with a disposable key; verify invalid or unreachable endpoints fail safely.
- [ ] Verify the custom AI endpoint rejects private/local IP destinations and redirects.
- [ ] Verify AI usage limits and provider errors are communicated without exposing secrets.
- [ ] Submit feedback as Member A; verify only the author and authorized staff can view it.
- [ ] Verify staff can update feedback status and reply, while unrelated members cannot.
- [ ] Verify bulk announcements remain disabled until email sending is explicitly configured and enabled.
- [ ] Verify announcement audience and authorization rules.
- [ ] Verify meeting-token endpoints reject malformed payloads and unauthorized requests.

## 9. Responsive, accessibility, and browser checks

- [ ] Complete the core flows on a desktop viewport.
- [ ] Complete the same flows on a narrow mobile viewport; check for clipped controls and horizontal overflow.
- [ ] Navigate key flows using keyboard only; verify visible focus and logical focus order.
- [ ] Check labels, error messages, dialogs, and status announcements with a screen reader.
- [ ] Verify loading, empty, success, and error states are understandable.
- [ ] Verify refresh/back navigation does not expose another user's data or lose unsaved work unexpectedly.
- [ ] Check the latest versions of at least two major browsers where available.

## 10. Operational and release checks

- [ ] Confirm staging uses a separate database, storage, email configuration, AI credentials, and secrets from production.
- [ ] Confirm staging cannot send real bulk email or real user notifications.
- [ ] Verify logs do not contain passwords, tokens, document contents, or AI secrets.
- [ ] Follow `docs/OPERATIONS_BACKUP_RESTORE_RUNBOOK.md` and verify backup creation and a restore drill using disposable/staging data only.
- [ ] Complete the review and sign-off items in `docs/PRIVACY_LAUNCH_REVIEW.md` before any public launch.
- [ ] Verify health checks, error reporting, and resource usage during normal test activity.
- [ ] Confirm cleanup of all synthetic accounts, uploaded files, test keys, and temporary environments.

## Test record

For each item, record:

| Field | Value |
|---|---|
| Test ID | |
| Result | PASS / FAIL / BLOCKED |
| Environment + commit SHA | |
| Browser / device | |
| Steps and observed result | |
| Evidence (redacted) | |
| Issue / follow-up | |

## Exit criteria

- All account, authorization, tenant-isolation, and Student Journey privacy tests pass.
- No unresolved critical or high-severity security issue remains.
- Mobile and accessibility checks have been completed or explicitly tracked as release blockers.
- Staging isolation, backup/restore, and operational checks are verified.
- Any failure has a reproducible test case and a tracked issue.
- Production deployment remains a separate, explicitly approved step.
