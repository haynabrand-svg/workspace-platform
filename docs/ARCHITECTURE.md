> **Accepted architecture decision:** see [ADR-0001](decisions/ADR-0001-campusflow-mvp-stack.md). The chosen MVP stack is Next.js + TypeScript, Django REST Framework, PostgreSQL and Railway hosting. The architecture below describes the broader codebase and future modules; it must not be read as an MVP delivery commitment.

# Workspace Platform — System Architecture

## 1. Architectural approach

The initial system will use a **Modular Monolith**: one deployable backend application divided into domain modules with explicit responsibilities and boundaries.

This keeps local development and deployment manageable while preserving the option to extract services later if measurable operational needs justify it. Microservices are not an MVP requirement.

## 2. Logical system view

```text
Browser / PWA
     |
     v
Frontend application
     |
     | HTTPS / REST API
     v
Backend application
     |
     +---- Identity and Sessions
     +---- Workspaces and Membership
     +---- Authorization
     +---- Storage and Files
     +---- Boxes and Pages
     +---- Projects and Tasks
     +---- Calendar
     +---- Collaboration
     +---- Search
     +---- Notifications and Audit
     |
     +---- PostgreSQL
     |
     +---- Object Storage
```

Redis, background workers and WebSockets may be introduced when a concrete feature requires them. They are not mandatory on day one.

## 3. Proposed technology baseline

These are candidate defaults, not irreversible decisions:

- Frontend: Next.js and React with TypeScript.
- Backend: Python, Django and Django REST Framework.
- Database: PostgreSQL.
- File storage: S3-compatible object storage behind an application storage interface.
- Background jobs: Celery and Redis only when asynchronous workloads justify them.
- Realtime: WebSockets later, after basic request/response workflows are stable.
- Testing: frontend and backend test frameworks selected with the implementation.

Before committing to deployment-specific services, validate local development, authentication, file upload/download and database migrations in a small proof of concept.

## 4. Frontend boundaries

Organize the frontend by feature rather than by individual page alone.

Candidate structure:

```text
frontend/
  src/
    app/
    features/
      authentication/
      dashboard/
      workspaces/
      boxes/
      files/
      pages/
      projects/
      tasks/
      calendar/
      collaboration/
      search/
      settings/
    components/
    hooks/
    services/
    types/
    lib/
```

Responsibilities:
- Render routes, views and reusable components.
- Handle local interaction and presentation state.
- Call documented backend APIs.
- Display loading, empty, success and error states.
- Provide responsive and accessible interactions.

The frontend is not an authorization boundary. Hiding a button or route never replaces server-side permission checks.

## 5. Backend boundaries

Candidate Django application structure:

```text
backend/
  config/
  apps/
    identity/
    workspaces/
    authorization/
    storage/
    boxes/
    pages/
    projects/
    tasks/
    calendar/
    collaboration/
    search/
    notifications/
    audit/
  common/
  tests/
  manage.py
```

Each domain module owns its models, validation and application logic. Cross-module operations should use explicit service interfaces or documented application-level functions. Avoid circular imports and direct manipulation of another module's internal state.

## 6. Domain responsibilities

| Domain | Responsibility |
|---|---|
| Identity | Users, authentication, sessions and recovery. |
| Workspaces | Personal spaces, shared Workspaces, memberships and invitations. |
| Authorization | Roles, grants and resource-level access checks. |
| Storage | File metadata, uploads, downloads and provider references. |
| Boxes | Box structure, layout and membership. |
| Pages | Notes and page content. |
| Projects | Project identity, membership and project metadata. |
| Tasks | Tasks, subtasks, priorities, status and dependencies. |
| Calendar | Events, scheduling and recurrence. |
| Collaboration | Sharing workflows and contextual comments. |
| Search | Indexing and querying content the requester may access. |
| Notifications | Delivery preferences and notification records. |
| Audit | Security-relevant and user-visible activity history. |

## 7. Data and ownership boundaries

Every resource must have an explicit ownership scope:
- Personal user scope.
- Workspace scope.
- Organization scope, when organization-level features are introduced.

Ownership, authorship and access are separate concepts. A creator does not necessarily remain the owner, and a person with access does not become the owner.

A user's Personal Space is never implicitly shared with a Workspace. Membership in a Workspace does not grant access to unrelated personal resources.

## 8. Authorization model

Authorization must be enforced on the server for every read and write operation.

Checks may consider:
- Requesting user.
- Active account and session.
- Resource owner and scope.
- Workspace membership and role.
- Explicit resource grants.
- Parent-resource restrictions.
- Resource state and provider permissions.

Use deny-by-default behavior. A Box permission must not automatically override a file's own access restrictions. External provider permissions remain authoritative for the underlying external file.

## 9. Storage architecture

Separate logical file identity from physical storage location.

A file record describes the resource; a storage object or external provider reference describes where its bytes live. A file may be referenced from several Boxes without duplicating its underlying content.

Internal object storage should be accessed through a storage abstraction so providers can be changed without rewriting file-management logic.

External references should store only the metadata and tokens required for the supported integration. Tokens must be protected and revocable.

## 10. API conventions

- Version public API routes (for example, `/api/v1/`).
- Use HTTPS in deployed environments.
- Validate all input on the server.
- Return consistent error structures and appropriate HTTP status codes.
- Paginate potentially large collections.
- Make retryable write operations idempotent where practical.
- Avoid exposing internal database identifiers or sensitive provider details unnecessarily.
- Document endpoints and authorization requirements.

## 11. Realtime and background processing

The MVP can begin with standard HTTP requests and responses.

Add background jobs for work that is slow or should not block a request, such as large file processing, email delivery or scheduled reminders.

Add realtime transport only when presence, collaborative updates or live notifications are implemented. Realtime events must still respect the same authorization rules as API requests.

## 12. Reliability

Plan for:
- Database migrations and rollback strategy.
- Backups and tested restoration.
- File upload limits and safe streaming.
- Retry policies with idempotency.
- Timeouts and graceful error handling.
- Observability without logging secrets or unnecessary personal content.
- Automated tests for permission boundaries and critical workflows.

## 13. AI boundary

No AI APIs, models, agents, AI-specific database tables or assistant interface are part of the MVP. The product must remain useful if no AI provider is ever configured.

## 14. Architecture evolution

Extract a module into a separate service only when there is a demonstrated reason, such as independent scaling, isolation, deployment cadence or operational ownership. Keep the initial system understandable and testable.
