# Development Guide

## 1. Current repository status

The repository begins as a documentation-first project. Application source folders will be added only when the initial technology proof of concept is ready.

## 2. Working principles

- Inspect existing code before changing it.
- Keep changes small and focused.
- Do not mix unrelated features in one change.
- Add tests with behavior changes.
- Update documentation when architecture or behavior changes.
- Avoid adding dependencies without a concrete need.
- Never commit secrets, tokens, private keys or production data.
- Do not introduce AI services into the MVP.

## 3. Proposed repository layout

```text
workspace-platform/
├── frontend/
├── backend/
├── infrastructure/
├── docs/
│   └── decisions/
├── tests/
├── .gitignore
└── README.md
```

The frontend and backend folders will be populated when their respective stacks are validated. Infrastructure configuration should remain minimal until a deployment target is selected.

## 4. Development sequence

1. Confirm the stack with a minimal proof of concept.
2. Establish formatting, linting and test commands.
3. Configure local environment variables using an ignored example template.
4. Implement identity and ownership foundations.
5. Implement server-side authorization and tests.
6. Add one domain module at a time.
7. Connect the UI to documented API endpoints.
8. Run the full relevant test suite before merging.

## 5. Quality gates

A change is ready when:
- It has a clear purpose and bounded scope.
- Existing behavior has not regressed.
- Validation and error states are handled.
- Authorization is tested where relevant.
- Automated tests pass.
- Documentation is updated where necessary.
- No secret or personal data is included.

## 6. Environment and secrets

Use environment variables for local configuration. Commit only a safe example file with placeholder values. Keep actual credentials in local ignored files or a secret manager.

Never paste production credentials into source code, documentation, issues or chat logs.

## 7. Git workflow

Use descriptive commit messages, for example:
- `docs: define initial data model`
- `feat(auth): add account registration`
- `test(permissions): cover cross-workspace access`
- `fix(files): validate upload size`

For larger features, use a feature branch and review the diff before merging into `main`. Avoid force-pushing shared branches.

## 8. Testing strategy

- Unit tests for domain logic and validation.
- Integration tests for database and API behavior.
- Authorization tests for allowed and denied access.
- End-to-end tests for essential user workflows.
- Regression tests for resolved defects.

Critical tests should cover personal/Workspace separation, resource sharing, file access and destructive operations.

## 9. Dependency policy

Add a dependency only when:
- A current requirement needs it.
- The maintenance and security posture is acceptable.
- A simpler built-in solution is insufficient.
- The dependency can be tested and updated.

Do not install future-phase technologies in advance.

## 10. Definition of done

A feature is not complete merely because its interface exists. It must have working backend behavior, permission checks, validation, error handling, tests and appropriate documentation.
