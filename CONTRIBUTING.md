# Contributing

Thank you for your interest in Workspace Platform. The project is being built incrementally, with privacy, maintainability and a usable core experience taking priority over feature volume.

## Before you start

- Read the [project overview](docs/PROJECT_OVERVIEW.md), [architecture](docs/ARCHITECTURE.md) and [development guide](docs/DEVELOPMENT_GUIDE.md).
- Check the open issues and pull requests to avoid duplicating work.
- For a significant change, open an issue or discussion first so the scope can be agreed.

## Development workflow

1. Fork the repository.
2. Create a focused branch from `main`, for example `feature/box-templates` or `fix/note-save-state`.
3. Keep changes small and limited to one concern.
4. Add or update tests for behavior changes.
5. Run the relevant checks before opening a pull request.
6. Open a pull request against `main` and explain what changed, why it is needed and how it was tested.

Do not push directly to `main`.

## Local checks

### Frontend

From `frontend/`:

```bash
npm install
npm run lint
npm run typecheck
npm run build
```

### Backend

From `backend/`:

```bash
pip install -r requirements.txt
python manage.py check
python manage.py test
```

## Product and engineering principles

- The core application must remain usable without AI.
- Keep user data private by default and enforce permissions on the server.
- Do not expose secrets, tokens, personal data or production credentials in code, issues, screenshots or logs.
- Prefer existing modules and shared models over one-off implementations.
- Do not introduce a new dependency without explaining why it is needed.
- Keep accessibility and responsive behavior in mind.
- Update relevant documentation when architecture, setup or user-facing behavior changes.

## Pull requests

A pull request should be reviewable and include:

- A clear description of the problem and solution.
- Screenshots or a short recording for visual changes, when useful.
- Tests and checks performed, including anything not tested.
- Known limitations or follow-up work.

All contributions are subject to review. Opening a pull request does not guarantee that a change will be accepted or merged.
