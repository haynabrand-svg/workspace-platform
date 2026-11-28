# Technical Prototype — Foundation

## Goal

Validate the smallest complete path between the web interface and the API before implementing product features.

## Initial stack

- Web: Next.js App Router, React and TypeScript.
- Runtime: Node.js 22.
- API: Django 5.2 LTS and Django REST Framework.
- Python: 3.13.
- Database: SQLite for zero-configuration local smoke tests; PostgreSQL is the intended application database and is supported through environment configuration.
- API prefix: `/api/v1/`.

These are stable-version choices for the prototype. Recheck patch releases before deployment.

Official references:
- Next.js installation and Node.js requirements: https://nextjs.org/docs/app/getting-started/installation
- Django supported releases: https://www.djangoproject.com/download/
- Django Python compatibility: https://docs.djangoproject.com/en/5.2/faq/install/
- Django REST Framework requirements: https://www.django-rest-framework.org/

## Included

- A Next.js workspace overview with an API connection indicator.
- A Django API health endpoint at `GET /api/v1/health/`.
- Backend tests for the successful health response and rejected POST request.
- Environment examples and repository ignore rules.
- PostgreSQL configuration, with SQLite as the local default.

## Local setup

### Backend

From the repository root:

```bash
cd backend
python -m venv .venv
# Activate the virtual environment for your operating system.
python -m pip install -r requirements.txt
python manage.py check
python manage.py test
python manage.py runserver 8000
```

The default local database is SQLite. To use PostgreSQL, create a database and set `DB_ENGINE=postgres` plus the `POSTGRES_*` variables from `.env.example` in the environment before running Django.

### Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. The page should report that the API is connected when Django is running.

## Acceptance criteria

- Django's system check completes successfully.
- Backend tests pass.
- `GET /api/v1/health/` returns HTTP 200 and JSON status `ok`.
- The Next.js app starts and renders the home page.
- The connection indicator changes to Connected when the API is reachable and Waiting when it is not.
- No credentials or local environment files are committed.

## Scope limits

This is an early technical prototype, not the application MVP. It includes a first Boxes module, but does not yet include authentication, per-user data ownership, file uploads, production security configuration or deployment.

## Verification status

The automated GitHub Actions checks passed on the current prototype branch revision (`81b6c01`):

- Frontend dependencies installed successfully.
- ESLint passed.
- TypeScript type-check passed.
- Next.js production build passed.
- Django system check passed.
- Backend tests passed.

A manual browser smoke test was also completed in the Codespaces development environment:

- The Next.js home page rendered successfully.
- The page displayed the API connection indicator as **Connected** while Django was running.
- An initial React hydration warning appeared in the regular browser session alongside Microsoft Translator-injected attributes and translated text. The warning did not appear in a private browser window with translation disabled, indicating that browser translation was the cause of that observed mismatch rather than an application rendering defect.

The prototype has therefore passed its automated checks and the basic frontend-to-backend browser smoke test. This does not change the current scope limits: the prototype is not yet the application MVP and is not production-ready.


## First product module: Boxes

The first functional module is implemented on the `prototype/foundation` branch.

- A Box has a name, optional description, color key, creation timestamp and last-updated timestamp.
- The Django REST API exposes list, create, retrieve, partial update and delete operations at `/api/v1/boxes/`.
- The Next.js application provides a Boxes page at `/boxes`, with create, list, edit and delete actions.
- Next.js route handlers proxy browser requests to Django, so the browser does not need to call the backend port directly.
- The first migration is included at `backend/apps/boxes/migrations/0001_initial.py`.
- API tests cover creating, listing, updating and deleting Boxes.

This is an early functional slice, not yet a complete workspace system. Authentication, per-user ownership, permissions, contents inside a Box, user accounts and production deployment are not included. The API is currently open in this prototype and must not be exposed publicly with real or sensitive data.

GitHub Actions passed for the initial Boxes implementation (backend configuration and tests; frontend lint, TypeScript and production build). The interface edit action and Box detail page were added in subsequent commits; their automated checks run through the same CI workflow.


The Boxes list links to an individual detail page at `/boxes/[id]`. The detail page retrieves the selected Box through a Next.js API route and currently displays an honest empty state for its future contents. No generic content model has been introduced yet: the relationship between Boxes, Pages/Notes, Files and Projects will be designed before those features are implemented.
