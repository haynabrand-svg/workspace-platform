# Workspace Platform

A modular digital workspace for file management, customizable workspaces, project management and collaboration.

## Vision

Workspace Platform brings personal organization and team collaboration into one coherent environment. Users can manage files, notes, projects, tasks and shared workspaces without having to treat every resource as a separate application.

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

## Documentation

- [Project overview](docs/PROJECT_OVERVIEW.md)
- [System architecture](docs/ARCHITECTURE.md)
- [Conceptual database schema](docs/DATABASE_SCHEMA.md)
- [Security and data governance](docs/SECURITY_AND_DATA_GOVERNANCE.md)
- [Roadmap](docs/ROADMAP.md)
- [Development guide](docs/DEVELOPMENT_GUIDE.md)
- [Architecture decisions](docs/decisions/0001-modular-monolith.md)

## Status

This repository currently contains the initial product and technical documentation. Application code has not yet been scaffolded. Technology choices are proposed defaults and must be validated with a small technical proof of concept before being treated as permanent.

## Development approach

Build incrementally, test each module, keep dependencies explicit, and avoid implementing future features before the MVP needs them. See the development guide before making structural changes.
