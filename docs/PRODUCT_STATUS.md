# Campus Flow — product status

Last reviewed: 25 December 2026
Production baseline: `prototype/foundation` at `e3bbee4e65056ac257963adf0a67db143a2a0410`
Audit branch under review: `audit/campus-flow-readiness` (not deployed)

## Product scope

Campus Flow is intended to become a personal student workspace. The current codebase contains a broader prototype than the first MVP. The presence of a module in the repository does not, by itself, mean that the module has passed end-to-end acceptance testing or is ready for a broad public launch.

The deliberately narrow first MVP remains:
- Account and session management.
- Personal Boxes.
- Notes.
- Private Files.

Other modules below are prototype capabilities and must pass their own functional, security, accessibility and mobile acceptance checks before being described as production-ready.

## Implemented prototype areas

- **Personal workspace:** dashboard, Boxes, Notes, Files, Pages, quick capture and personal project/task APIs.
- **Projects:** personal projects and shared workspace projects, task statuses, priorities, due dates and workspace-based assignment/roles. Personal project data is scoped to its owner; shared project data is scoped to workspace membership.
- **School Life:** course and study-planning workflows, assignments, exams and calendar views.
- **Student Journey:** private student profiles, opportunity search, profile matching, saved opportunities, application tracking, student documents and CV/statement drafts with PDF/DOCX export.
- **Opportunity details and curation:** category and eligibility details, official links, verification labels and staff-only curation. The curated catalogue currently contains 22 records according to the release notes for this code baseline. It is not exhaustive and is not automatically crawled worldwide.
- **Design Studio / Student Studio:** templates, formats, previews, editable designs and image selection/upload features.
- **AI Provider Centre:** OpenAI, Anthropic, Gemini, Mistral, Groq, OpenRouter, DeepSeek and custom OpenAI-compatible HTTPS endpoints. Provider keys are encrypted at rest. Users must configure a model, test the connection and explicitly consent before each prompt is sent.

## Verified release evidence

For commit `e3bbee4e65056ac257963adf0a67db143a2a0410`:
- Frontend ESLint, TypeScript and production build passed.
- Backend Django checks and migration consistency passed.
- 229 backend tests passed.
- Railway production frontend and backend deployments reported success; frontend, backend and PostgreSQL were online at the last recorded environment check.
- Railway verifiers confirmed the public landing page and backend health endpoint.

These checks validate the recorded commit and deployment health. They are not a substitute for full end-to-end testing of every private user workflow with representative student and staff accounts.

## Important boundaries and known gaps

- A public-source verification label means a staff member checked an official public page. It is not university approval, endorsement or a partnership.
- Institution-confirmed and partnership-confirmed labels require direct evidence recorded internally. No university partnership is claimed by the current prototype.
- A match score measures profile relevance against published criteria. It is not an admission probability, scholarship probability or guarantee.
- Students provide their own personal answers, verify facts, make decisions and submit through the institution's official portal. Campus Flow does not submit applications or impersonate students.
- AI prompts are sent only after the student initiates a request and confirms consent. Only the text entered in the prompt is sent; profiles, files and project records are not attached automatically.
- AI usage figures are not dollar estimates. API billing is controlled by the provider; Campus Flow does not currently enforce a dollar spending cap.
- Custom AI endpoints must be public HTTPS on port 443 and resolve only to public IP addresses. The audit branch re-resolves at request time, connects to the exact validated IP, preserves TLS SNI/certificate hostname verification against the requested hostname, blocks redirects, and rejects private-network resolutions. Regression tests cover pinned-IP connection behavior and request-time private DNS rejection. The full audit CI run `51586201614` passed on PR head `6116d51be1c24aead0d2c221e9e66645ea880bcb`; a production network-security review is still required before broad launch.
- Shared task management is controlled per Workspace by its owner or an administrator. The `members_can_manage_tasks` setting defaults to false; when enabled, ordinary members may create, edit, assign and delete shared tasks. Owners/admins retain task-management access. The task API and idea-to-task conversion enforce the setting, and the Projects UI reflects the effective permission.
- A voice recording attached to a note in a shared Box defaults to private. The note author can explicitly share the recording with current Workspace members; only shared recordings are exposed through the Files preview/download API. Collaborators cannot change the author's audio visibility or replace/remove the author's recording.
- Team reminders are in-app only. Email and push notifications are not implemented.
- Account email verification and MFA are not implemented.
- **Account data rights:** the identity API currently exposes registration, login, refresh, blacklist and password-reset routes, but no self-service account deletion or personal-data export endpoint was found in the identity route set. Define and implement a verified account-deletion/export workflow, including retention exceptions and deletion of associated personal data, before broad public launch; confirm the final requirements with privacy counsel. Password recovery depends on correctly configured production email delivery.

- **Account deletion must not be implemented as a blind user-row cascade.** The model review found shared records whose direct owner/author foreign keys use `CASCADE` (for example shared Boxes, Projects and their Tasks, Studio Boards, Design Documents, Ideas and comments). Deleting a member could therefore erase material still used by a Workspace. FileAsset deletion can also remove bytes referenced by other Notes because `Note.audio_file` uses `SET_NULL`. Conversely, `PROTECT` relations currently block deletion while the account is referenced by `Workspace.created_by`, `WorkspaceInvitation.created_by`, `ReleaseAnnouncement.created_by`, or `FeedbackReply.sender`. Other attribution links use `SET_NULL` (for example task assignees and opportunity curators). A safe workflow must first transfer or preserve shared ownership, revoke memberships/invitations/sessions, distinguish private from shared files and recordings, and deliberately anonymize or retain only records with a documented lawful basis. It must also delete or securely detach AI provider credentials and personal Student Journey content. No deletion endpoint has been added until these cross-model rules and retention policy are specified and tested.
- **Personal-data export scope identified for implementation planning:** user account/profile and consent/preferences; personal Boxes, Notes, Pages, Projects/Tasks, Files (including stored file bytes), Study records, Student Journey profile/applications/documents, feedback submissions, AI usage metadata and connected-provider configuration metadata. Export must exclude other users' content and must never reveal decrypted AI API keys, auth/session tokens, password hashes, invitation token digests, or other credentials. Shared content requires an explicit policy for the requesting member's authored contributions versus Workspace-owned records.
- DRF request throttling currently relies on Django's default local-memory cache because no shared cache backend is configured in `backend/config/settings.py`. Counters are therefore process-local and should not be treated as a robust distributed abuse-control mechanism if the backend runs multiple workers or replicas. Before broad public launch or horizontal scaling, configure and verify a shared cache backend; this can be assessed separately without adding a paid service.
- Shared whiteboards use periodic refresh, not true real-time co-editing.
- The current file implementation stores file bytes in PostgreSQL. Storage capacity, backup/restore, quota enforcement and migration to object storage need a separate operational review before scaling.

## Current audit changes — not yet released

The isolated audit branch includes the following corrections:
- The Files API builds its download URL from the named, versioned backend route, with a regression assertion.
- Shared Boxes and Projects cannot be moved between personal and shared spaces or between Workspaces after creation. A user who is an admin in one Workspace but only a member in another cannot move shared resources across that boundary; regression tests cover both APIs.
- Files already linked to a shared Workspace cannot be transferred to another Workspace or detached into a personal space by an administrator. A file owner can still explicitly attach their personal file to a shared resource; regression tests cover both the denied cross-Workspace transfer and the intentional personal-to-shared action.
- Shared Design Studio documents now require current Workspace membership for both list and detail access. A creator removed from a Workspace no longer retains access solely through document ownership; the document remains available to current members. Regression coverage checks list, detail and update access after removal.
- Shared Notes and Pages expose a can_delete capability. Collaborators can continue editing shared content, but cannot delete another member's note or page; the author or a Workspace owner/admin can delete. Collaborators cannot move another author's Page to a different Box. The UI hides unavailable delete actions and disables location controls while editing another member's content. Regression tests cover collaborator denial and author/admin access.
- Note and Page rich-text content is capped at 100,000 characters at the API boundary to prevent oversized editor payloads. Regression tests cover both limits.
- AI assistance, meeting-token, Studio Board, Design Studio update, password-reset confirmation, and Student Journey document-template generation endpoints reject non-object JSON payloads with a controlled 400 response rather than failing on unexpected data shapes. Regression tests cover these malformed requests.
- Pending Workspace invitations created by an administrator are automatically revoked when that administrator is removed or demoted to member, preventing a former administrator's unaccepted invite links from continuing to grant access. Regression tests cover both role-change paths.
- Shared Studio Boards require current workspace membership. A creator removed from the workspace loses access, while remaining members retain access and the board is not deleted; regression coverage checks list, detail and update access.
- Shared Boxes and Projects can be managed only by workspace owners/admins, even when the current member originally created the resource. Personal Boxes and Projects remain manageable by their owners. Regression tests cover member denial, owner/admin access and the project `can_manage` indicator.
- The Boxes API now exposes a `can_manage` capability, and the Boxes library hides edit/delete actions from ordinary Workspace members. Members may still create a shared Box, but only an owner/admin can manage it afterwards. Box detail also hides deletion for shared Notes unless the viewer is the note author or a Workspace owner/admin; the API remains authoritative.
- Shared Files follow the same owner/admin management boundary. A member who created a file in a shared Box or Project cannot independently edit/delete it unless they are a workspace owner/admin; personal files remain manageable by their owner.
- Files linked to a shared Workspace Box or Project cannot be stored inside a member's private folder. Shared assets remain at the shared library root so other Workspace members can discover them. Regression tests cover rejected private-folder uploads and successful shared-root uploads.
- Deleting or replacing an audio attachment from one note no longer deletes the underlying file while another note still references it. Regression tests cover both operations.
- Task updates cannot move a task from a personal project into a shared Workspace, or between separate Workspaces. Assignees on shared tasks must be members of that Workspace; personal task assignments are restricted to the personal project owner. A subtask must remain in the same project as its parent. Regression tests cover cross-boundary move attempts.
- Workspace owners/admins control whether ordinary members can manage shared tasks with `members_can_manage_tasks` (default false). The rule covers task creation, editing, assignment, deletion and accepted-idea conversion into a task. API and UI expose the effective permission; tests cover denied and enabled member actions and admin configuration.
- Notes have per-recording `audio_visibility` (`private` by default or `shared`). Only the note author can change the setting. Private audio is omitted from collaborator note responses and cannot be previewed/downloaded by other members; explicitly shared audio is accessible only to members of that note's Workspace. Regression tests cover private/shared access and owner-only controls.
- Collaborators may edit the content of a shared note, but cannot move another author's note to a different Box or a private space. The note's author retains control of its location and audio settings; a regression test checks that a collaborator's attempted move is ignored while their content edit remains available.
- Student Journey opportunity matching no longer treats "international" as a hard-coded exclusion of UK applicants. It compares the applicant's nationality with the programme's host country; when nationality or destination is missing, it reports `needs_review` instead of guessing. Regression tests cover host-country matches and missing information.
- Student Journey matching now downgrades unverified or more-than-30-day-old opportunity records to `needs_review`; an old or missing source check cannot produce a `likely_eligible` label. Opportunity cards display the main matching reasons, blockers and missing information alongside the score disclaimer.
- Student Journey profile inputs now enforce text-only bounded list items (with field-specific limits), a maximum of 50 entries per list, a 50,000-character combined limit across profile lists, non-negative budgets/grades, a positive grading scale and grades that do not exceed the stated scale. Generated templates are also capped at 100,000 characters. Regression tests cover invalid and oversized input.
- Student Journey document drafts are capped at 100,000 characters. CV imports that extract more text are rejected before the original file is stored, avoiding oversized draft records and orphaned source files. Regression tests cover the API limit.

The dedicated audit-branch CI workflow passed on PR head `084ee3ca331e1d624ca14afebe4db332b9a10f71` (pull-request run `51606529333`): frontend dependency installation, ESLint, TypeScript and production build passed; backend dependency installation, Django checks, migration consistency and all 250 backend tests passed. The documentation follow-up run `51606894979` passed, and the password-reset session-revocation follow-up run `51607822391` passed. Full CI run `51640615551` passed on PR head `57a28bbdebae1f740ffd31fb5ac549ad851f209f`: frontend ESLint, TypeScript and production build passed; Django checks and migration consistency passed; all 259 backend tests passed. The audit changes remain unmerged and undeployed. Follow-up CI run `51648445577` passed both backend and frontend jobs after password-reset confirmation input hardening; the documentation follow-up run `51648532035` also passed both jobs, including Django checks, migration consistency, backend tests, ESLint, TypeScript and frontend build. Full CI run `51645385137` passed on code head `2606dab985f431231b3032ce0f3eefbb4a35d87b`: frontend ESLint, TypeScript and production build passed; Django checks and migration consistency passed; all 277 backend tests passed. The audit branch remains unmerged and undeployed. Latest Student Journey malformed-payload hardening passed CI run `51652208046` (frontend and backend checks).

## Additional audit observations

- File-library UI now receives a server-computed `can_manage` flag for each asset. Delete controls are shown only when the current user is allowed to manage that file; the API remains the security boundary. A regression test checks personal owner, shared owner and ordinary member results.

- **Session refresh architecture corrected in the audit branch; verification remains outstanding:** the home dashboard and staff control room now call `backendFetch` with automatic refresh disabled during Server Component rendering. On an expired access token, they render a small client-side session component that calls the new `POST /api/auth/refresh` Route Handler; that handler owns cookie mutation and then refreshes the current route. Route Handler API requests can still refresh automatically. Refresh requests are deduplicated within a single frontend Node.js process, and a successful rotated token pair is briefly reused for 30 seconds so slightly staggered requests carrying the previous cookie do not immediately replay a blacklisted token. Invalid/missing refresh tokens clear both cookies; temporary backend/network failures preserve cookies and show a retry option. **Limit:** this coordination is process-local, not shared across multiple frontend replicas. Before horizontal scaling, use a shared coordination mechanism or another design with equivalent cross-instance guarantees. CI and isolated manual QA for expired sessions, overlapping requests, invalid tokens and backend outages must pass before this issue can be considered closed.
- Account registration requires explicit terms/privacy consent, stores a consent record, hashes passwords through Django's user manager and returns a generic duplicate-account error. Login and registration are rate-limited. The duplicate-email check is case-insensitive at the application layer, but the default user email field is not protected by a database-level unique constraint; two concurrent registrations could therefore race past the pre-check. Do not add a uniqueness migration until existing production records have been checked and a safe duplicate-resolution plan is agreed. Password recovery uses a generic response for known/unknown email addresses, a Django one-time token and password validation; email delivery errors are not exposed to the caller. A successful password reset now blacklists every outstanding refresh token so previous sessions cannot be refreshed. Session lifecycle regression tests now cover refresh rotation, rejection of a replayed refresh token, explicit blacklist revocation and inactive-account login denial. Account-level email verification and MFA are still not implemented.
- Product-update email verification is a separate opt-in flow: its signed token is bound to the current account email and a server-side nonce, expires after 24 hours and is invalidated after use. Bulk announcement delivery remains disabled until an email service is configured and sending is explicitly enabled.
- Feedback submissions are private to their owner; staff can review all submissions, change status and reply. Non-staff users cannot reply or change status, and users cannot read another user's detail record.
- Study courses, study items, weekly goals and summaries are scoped to the authenticated user. A study item can reference only a course owned by that same user.
- Workspace task-management policy is now explicit and configurable by owners/admins. Ordinary members are denied by default until the Workspace setting is enabled; owners/admins can always manage tasks.

## Required before broad public launch

1. Complete end-to-end testing of registration, login, recovery, logout, private data access and all core CRUD flows.
2. Test personal/shared ownership boundaries for Boxes, projects, tasks, notes, files, documents and workspace roles, including denied cross-user requests.
3. Complete mobile, keyboard, screen-reader, loading, empty, error and slow-network reviews.
4. Review file upload/download controls, storage quotas, backup restoration and operational capacity.
5. Review custom AI endpoint network isolation, key lifecycle, provider terms, cost controls and abuse limits.
6. Complete privacy/legal review for student data, international data transfers, AI provider terms, retention and minors, including Senegalese data-protection requirements where applicable.
7. Decide and implement account email verification, MFA policy, notification consent and reliable email delivery before enabling account announcements or broad notifications.
8. Grow and maintain the opportunity catalogue through official sources and staff verification. Do not promise complete worldwide coverage.
9. Add email/push notifications, richer portfolio features and other future capabilities only after their acceptance criteria are defined and tested.

## Release governance

The active development branch is `prototype/foundation`. The pull request to `main` remains open as a draft and has not been merged. The December 2026 production deployment was made from the prototype branch after the recorded checks passed. Do not merge to `main` or deploy unverified changes without an explicit release decision.


- File deletion now refuses assets still referenced by one or more voice notes; the UI displays the API explanation so users can detach the recording from each note first. This prevents direct deletion from silently nulling note audio references.

- Automatic cleanup after removing/replacing a Note's audio now deletes only an otherwise-unreferenced personal asset; it preserves audio files that are still attached to a Box or Project.


- **Account export/closure:** `POST /api/v1/auth/export/` now provides a bounded, password-confirmed ZIP export of explicitly allowlisted records authored/owned by the authenticated account, including its owned file bytes. It excludes passwords, session tokens, AI API keys, invitation token digests, arbitrary preference JSON and other users' private records. The synchronous endpoint is rate-limited and enforces aggregate JSON/file/archive limits. A frontend screen is available at `/account/data-export` and linked from the dashboard and account preferences. Automated API tests cover password confirmation, cross-account isolation, file bytes and secret exclusion. There is not yet a frontend export screen, durable background export job, or account-closure API. Closure remains blocked on ownership transfer and retention/legal policy.

- The account lifecycle design now includes a model-by-model relation inventory covering Workspace ownership, shared Boxes/Notes/Pages/Projects/Tasks/Files, Studio Boards and Design Documents, Ideas/comments, Student Journey, Study, Meetings, Feedback, AI credentials/usage, announcements, preferences and activity events. It confirms that shared-content preservation and several `PROTECT` blockers must be resolved before any user-row deletion. This remains design work only; no deletion or export endpoint has been enabled.


## Release-readiness phases A–E (25 December 2026)

A consolidated execution tracker now records verified current state, implementation sequence and release gates for account data rights (A), security and abuse resistance (B), operational resilience (C), functional/accessibility QA (D), and legal/privacy launch governance (E). See `docs/RELEASE_READINESS_PHASES_A_TO_E.md`. This is a work tracker, not a claim that these phases are complete. Account export has a first bounded API implementation; its UI, async delivery for larger accounts, and account closure remain outstanding. Account-email verification, MFA, distributed throttling, backup/restore evidence, browser/device QA and legal review also remain outstanding.


- Phase B decision register: `docs/SECURITY_CONTROL_DECISIONS.md` records open account-email verification, MFA, shared-cache, session-refresh coordination and AI credential policy decisions. It does not claim those controls are implemented.
- Phase C runbook: `docs/OPERATIONS_BACKUP_RESTORE_RUNBOOK.md` describes backup and disposable restore requirements; no production backup or restore was performed.
- Phase E review checklist: `docs/PRIVACY_LAUNCH_REVIEW.md` records privacy, minors, AI/international transfer and legal sign-off requirements; no legal approval is claimed.


- **Account closure preparation:** a read-only impact preview is available at `GET /api/v1/auth/closure/impact/` and `/account/closure-preview`. It returns only account-scoped aggregate counts and identifies protected relationships that require resolution. It does not delete, transfer or anonymize records. Account closure itself remains disabled.


- **Latest automated verification for account lifecycle work:** GitHub Actions run `51804722165` passed backend Django checks, migration consistency and all 289 backend tests, plus frontend ESLint, TypeScript and production build. The run validated code commit `e68032a80834d0668eaba714f17441236177707b`; later commits on the branch update documentation only. No browser/device QA or deployment was performed.
