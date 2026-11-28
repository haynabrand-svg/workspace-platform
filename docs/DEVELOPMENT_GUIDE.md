# Development Guide

## 1. Current repository status

The repository contains the product documentation and a small technical prototype:
- Next.js frontend with a basic landing page and backend connection indicator.
- Django backend with a versioned health endpoint and a focused test.
- Local environment examples and ignore rules.

This is not yet the application MVP. Authentication, domain models, Boxes, file operations and production deployment are not implemented.

## 2. Working principles

- Inspect existing code before changing it.
- Keep changes small and focused.
- Do not mix unrelated features in one change.
- Add tests with behavior changes.
- Update documentation when architecture or behavior changes.
- Avoid adding dependencies without a concrete need.
- Never commit secrets, tokens, private keys or production data.
- Do not introduce AI services into the MVP.

## 3. Repository layout

```text
workspace-platform/
├── frontend/       # Next.js web application
├── backend/        # Django API
├── infrastructure/ # Deployment and service configuration, when needed
├── docs/
│   └── decisions/
├── tests/          # Cross-component and end-to-end tests, when introduced
└── README.md
```

## 4. Local development

See [Technical Prototype](TECHNICAL_PROTOTYPE.md) for the exact setup commands.

Backend checks:
```bash
cd backend
python -m pip install -r requirements.txt
python manage.py check
python manage.py test
```

Frontend checks:
```bash
cd frontend
npm install
npm run lint
npm run typecheck
npm run build
```

Run the backend on port 8000 and the frontend on port 3000 to test the API connection indicator.

## 5. Development sequence

1. Verify the technical prototype locally.
2. Establish formatting, linting and repeatable test commands.
3. Configure local environment variables using ignored files based on examples.
4. Implement identity and ownership foundations.
5. Implement server-side authorization and tests.
6. Add one domain module at a time.
7. Connect the UI to documented API endpoints.
8. Run the full relevant test suite before merging.

## 6. Quality gates

A change is ready when:
- It has a clear purpose and bounded scope.
- Existing behavior has not regressed.
- Validation and error states are handled.
- Authorization is tested where relevant.
- Automated tests pass.
- Documentation is updated where necessary.
- No secret or personal data is included.

## 7. Environment and secrets

Use environment variables for local configuration. Commit only safe example files with placeholder values. Keep actual credentials in local ignored files or a secret manager.

Never paste production credentials into source code, documentation, issues or chat logs.

## 8. Git workflow

Use descriptive commit messages, for example:
- `docs: define initial data model`
- `feat(auth): add account registration`
- `test(permissions): cover cross-workspace access`
- `fix(files): validate upload size`

For larger features, use a feature branch and review the diff before merging into `main`. Avoid force-pushing shared branches.

## 9. Testing strategy

- Unit tests for domain logic and validation.
- Integration tests for database and API behavior.
- Authorization tests for allowed and denied access.
- End-to-end tests for essential user workflows.
- Regression tests for resolved defects.

Critical tests should cover personal/Workspace separation, resource sharing, file access and destructive operations.

## 10. Dependency policy

Add a dependency only when:
- A current requirement needs it.
- The maintenance and security posture is acceptable.
- A simpler built-in solution is insufficient.
- The dependency can be tested and updated.

Do not install future-phase technologies in advance.

## 11. Definition of done

A feature is not complete merely because its interface exists. It must have working backend behavior, permission checks, validation, error handling, tests and appropriate documentation.
