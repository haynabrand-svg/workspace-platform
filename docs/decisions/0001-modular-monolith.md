# ADR 0001 — Start with a Modular Monolith

- Status: Accepted as the initial direction
- Date: 2026-11-23

## Context

Workspace Platform is an early-stage product with multiple related domains: identity, Workspaces, permissions, files, Boxes, pages, projects, tasks and collaboration.

Starting with distributed services would add deployment, networking, observability and data-consistency overhead before there is evidence that separate services are needed.

## Decision

Start with one backend application organized into domain modules with explicit responsibilities and interfaces.

The frontend communicates with the backend through a versioned API. PostgreSQL is the initial relational database. Object storage is accessed through an abstraction.

## Consequences

Positive:
- Easier local development and testing.
- Simpler deployment and operational model.
- Transactions can cover related domain operations where appropriate.
- Domain boundaries can be established before service extraction.

Trade-offs:
- Modules must avoid circular dependencies.
- A single deployment may eventually constrain independent scaling.
- Module boundaries require discipline and automated tests.

## Revisit when

Consider extracting a service only when measured scaling, isolation, reliability or team-ownership needs justify the operational cost. Microservices are not a goal by themselves.
