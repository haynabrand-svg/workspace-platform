# Workspace Platform

A collaborative workspace for students and communities to organize ideas, coordinate people and move projects forward.

## Vision

Workspace helps student groups, clubs, associations and community project teams bring people, ideas and shared work together. The product focuses on a clear group workflow: create a shared home, invite members, collect ideas and resources, turn agreed work into assigned tasks, and make progress visible.

## Product principles

- Personal data stays private unless the user explicitly shares it.
- Workspaces support teams and organizations without exposing members' personal spaces.
- Boxes are customizable workspaces; folders organize files; pages hold structured content.
- External file references must respect the source provider's permissions.
- Sensitive actions require authorization and appropriate confirmation.
- The core product must work without AI.

## MVP scope

1. Personal space and dashboard.
2. File manager and internal file storage.
3. Boxes, folders and pages/notes.
4. Projects and tasks.
5. Basic invitations, sharing, permissions and contextual comments.
6. Classic search.
7. Account settings.
8. Basic calendar, notifications and activity history.

AI services, full messenger, advanced integrations, advanced offline synchronization and automation are intentionally deferred.

## Repository structure

- `frontend/` — Next.js and TypeScript web application.
- `backend/` — Django API.
- `docs/` — product, architecture and development documentation.

## Documentation

- [Project overview](docs/PROJECT_OVERVIEW.md)
- [System architecture](docs/ARCHITECTURE.md)
- [Conceptual database schema](docs/DATABASE_SCHEMA.md)
- [Security and data governance](docs/SECURITY_AND_DATA_GOVERNANCE.md)
- [Roadmap](docs/ROADMAP.md)
- [Development guide](docs/DEVELOPMENT_GUIDE.md)
- [Contributing](CONTRIBUTING.md)
- [Technical prototype setup](docs/TECHNICAL_PROTOTYPE.md)
- [Architecture decisions](docs/decisions/0001-modular-monolith.md)
- [Prototype stack decision](docs/decisions/0002-prototype-stack.md)

## Status

The repository contains an early web prototype: account registration and login, a personal dashboard, private Boxes, and Pages & Notes inside each Box. Files and Projects are visible as upcoming modules, not yet functional. The prototype is still under active development and has not yet been verified through a complete browser-based user journey.

## Development approach

Build incrementally, test each module, keep dependencies explicit, and avoid implementing future features before the MVP needs them. See the development guide before making structural changes.
