# CampusFlow — Project Overview

## 1. Product decision

**Product name:** CampusFlow  
**Initial audience:** individual students  
**Core promise:** one calm, private place to organize study materials and personal academic work.

The first release is designed for students, not SMEs, companies, associations or enterprise teams. Those audiences are explicitly deferred.

## 2. MVP scope

The MVP contains exactly four user-facing capabilities:

1. Account and authentication.
2. Personal Boxes to organize materials.
3. Notes, optionally linked to a Box.
4. Private file storage and retrieval.

Projects, tasks, calendars, collaboration, sharing, notifications, AI, opportunity discovery, portfolio, Design Studio and enterprise administration are outside the MVP. Existing code for later experiments may remain in the repository, but it is not a launch promise.

## 3. Product principles

- Student-first language and workflows.
- Privacy by default; each resource belongs to one student.
- Simple enough to use on a phone.
- Resilient on slow or unstable connections: small payloads, clear loading/error states, retryable operations and no unnecessary background requests.
- Useful without AI or paid third-party integrations.
- No feature is considered complete until its server behavior, ownership checks, validation, tests and empty/error states work.

## 4. Core concepts

- **Account:** one student's identity and authentication.
- **Box:** a personal container for organizing study materials.
- **Note:** text content owned by a student and optionally attached to one of that student's Boxes.
- **File:** a private uploaded object with metadata, owned by a student and optionally organized in a folder or Box.

## 5. Data model and API

The MVP target is a small logical schema documented in [MVP Data Model](MVP_DATA_MODEL.md), with API routes documented in [MVP API Routes](MVP_API_ROUTES.md). Framework-managed authentication tables are infrastructure. Legacy tables are not to be dropped without a reviewed, reversible migration and data backup.

## 6. Technology and hosting

The accepted decision is recorded in [ADR-0001](decisions/ADR-0001-campusflow-mvp-stack.md): Next.js + TypeScript, Django REST Framework, PostgreSQL and Railway for the initial deployment.

## 7. Privacy and launch boundaries

Before public launch, assess Senegal Law No. 2008-12 and applicable implementing texts with qualified local counsel, and confirm any CDP formalities, data-controller details, retention, processors and international transfers. See [Security and Data Governance](SECURITY_AND_DATA_GOVERNANCE.md).

## 8. Success criteria

A student can create an account, sign in, create and manage personal Boxes, write and manage Notes, and upload/list/download/delete their own Files. Automated tests demonstrate that one student cannot access another student's resources.

## 9. Repository naming

CampusFlow is the sole product name. The repository currently retains the GitHub slug `workspace-platform` as a technical URL; this is not a second brand. Rename the repository slug separately when the owner is ready to update external links and integrations.
