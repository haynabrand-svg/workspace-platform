# ADR-0001: CampusFlow MVP technology and hosting

- Status: Accepted for the MVP baseline
- Date: 2026-12-20
- Decision owners: CampusFlow project owner

## Context
The project needs a small, maintainable web application for students, with private accounts, Boxes, Notes and Files. The team needs one deployable frontend and one API rather than multiple services.

## Decision
- Product name: **CampusFlow**. Use this name in the interface, documentation, package display metadata and communications. The GitHub repository slug may remain `workspace-platform` temporarily; it is a technical identifier, not a second product brand.
- Audience: **individual students** for the first MVP. Do not optimize the MVP for companies, associations, SMEs or enterprise administration.
- Frontend: Next.js App Router, React and TypeScript.
- Backend: Django 5.2 LTS and Django REST Framework, as a modular monolith.
- Database: PostgreSQL in deployed environments; SQLite only for local quick-start and tests where appropriate.
- File storage: current bounded local/database prototype implementation; move file bytes to private S3-compatible object storage before scaling or storing substantial user data.
- Hosting: Railway for the current prototype deployment, with frontend and backend services and managed PostgreSQL. This is the chosen initial hosting platform, not a claim that vendor lock-in is permanent.
- Transport: HTTPS in deployed environments; versioned REST API under `/api/v1/`.

## MVP scope (P0)
1. Account registration, login, logout/session handling.
2. Personal Boxes: create, list, edit and delete.
3. Notes: create, read, edit and delete, optionally linked to a Box.
4. Files: upload, list, download and delete, with strict ownership checks.

Projects, tasks, calendar, meetings, shared workspaces, invitations, comments, notifications, AI, opportunity discovery, portfolio, design studio and admin analytics are out of MVP scope. Existing code may remain in the repository but is not a release commitment; hide or disable unfinished modules from the MVP navigation and do not add new dependencies to them.

## Consequences
- A modular monolith is easier to develop and operate with a small team.
- Existing Next.js/Django/Railway investments are retained.
- The MVP can be tested around one student account and personal data ownership.
- Existing advanced models are not deleted in this decision. Schema simplification must be incremental, migration-backed and reviewed; never drop user data as a scope-reduction shortcut.

## Alternatives considered
- A single Next.js backend: rejected because the existing Django API and authentication implementation are already established.
- Microservices: rejected due to operational overhead.
- Multi-audience workspace product: deferred because it multiplies authorization and product complexity.
