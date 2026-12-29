# ADR 0002 — Initial Prototype Technology Stack

- Status: Accepted for the prototype; subject to validation
- Date: 2026-11-23

## Context

The project needs a practical web frontend and API that can be developed and tested independently while remaining straightforward to maintain. The first milestone is only a connectivity and development-workflow prototype, not a production application.

## Decision

Use the following baseline for the prototype:

- Next.js App Router with React and TypeScript.
- Node.js 22 for local frontend development.
- Django 5.2 LTS with Django REST Framework.
- Python 3.13.
- PostgreSQL as the intended application database.
- SQLite as the default zero-configuration local smoke-test database only.

Django 5.2 LTS is preferred over the newer feature release for this initial baseline because its published extended-support window runs through April 2028. Re-evaluate the LTS upgrade path when the next LTS release is available.

The frontend uses a server-side health request for the first API connection test, so a browser CORS configuration is not needed for this initial prototype.

## Consequences

- The team can validate the frontend-to-backend request path without introducing authentication or product-domain complexity.
- The backend can be started locally without a PostgreSQL server for the initial smoke test.
- PostgreSQL configuration is included so the intended database can be tested separately.
- SQLite must not be treated as the production database decision.
- Dependency versions and patch releases must be reviewed before deployment.

## References

- Next.js installation requirements: https://nextjs.org/docs/app/getting-started/installation
- Django supported releases: https://www.djangoproject.com/download/
- Django 5.2 installation and Python compatibility: https://docs.djangoproject.com/en/5.2/faq/install/
- Django REST Framework requirements: https://www.django-rest-framework.org/
