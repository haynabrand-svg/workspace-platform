# CampusFlow MVP roadmap

Planning baseline: 20 December 2026. Dates are target windows, not public launch promises. A phase advances only when its acceptance criteria pass.

## Product decision
CampusFlow is for individual students in the first release. MVP scope is limited to account/authentication, Boxes, Notes and Files. All other product modules are deferred.

## Phases and measurable acceptance criteria

| Phase | Target dates | Deliverable | Acceptance criteria |
|---|---|---|---|
| 0. Product foundation | 20–27 Dec 2026 | Product name, student target, ADR, schema, API contract, repo hygiene | ADR accepted; 4 MVP modules listed; no conflicting brand in user-facing pages; docs and setup examples present |
| 1. Accounts | 28 Dec 2026–10 Jan 2027 | Registration, login, logout, session handling | 100% of auth tests pass; password min 10 chars; login throttle 10/min; registration 5/hour; refresh 7 days; access token 15 min |
| 2. Boxes | 11–17 Jan 2027 | Personal Box CRUD | Student can create, list, edit and delete own Box; 100% cross-account denial tests pass; p95 list response under 500 ms on reference staging dataset |
| 3. Notes | 18–24 Jan 2027 | Notes CRUD and optional Box association | Create/edit/delete and autosave or explicit save reliable; linked Box must have same owner; zero cross-user data leaks in test suite |
| 4. Files | 25 Jan–7 Feb 2027 | Private upload, list, download, delete | Max 5 MiB/file; quota 25 MiB/account initially; MIME/extension validation; unauthorized download denied; upload/download test coverage |
| 5. Student pilot | 8–21 Feb 2027 | Mobile, slow-network and privacy hardening | Core flows usable at 360 px width; no horizontal overflow; loading/error/retry states; key pages usable at throttled 1.6 Mbps; Lighthouse mobile performance target ≥ 80 on staging |
| 6. Release review | 22–28 Feb 2027 | Backups, restore test, legal/privacy review, security review | Restore drill successful; no high/critical unresolved security finding; privacy notice approved for Senegal use; pilot feedback triaged |

## MVP exclusions
Projects, tasks, calendar, sharing, collaboration, workspaces, comments, notifications, AI, opportunity catalogue, design studio and enterprise administration are future-phase ideas, not MVP commitments.

## Release gate
No public launch until authentication recovery/verification decisions, personal-data obligations, file storage security, backups and access-control tests are reviewed. A roadmap date does not override a failed release gate.
