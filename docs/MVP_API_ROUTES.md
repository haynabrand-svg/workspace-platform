# CampusFlow MVP API routes

All API endpoints are versioned under `/api/v1/`. Protected endpoints require a valid authenticated session. The MVP exposes only account, Boxes, Notes and Files as user-facing capabilities.

## MVP routes

| Method | Route | Purpose | Access |
|---|---|---|---|
| POST | `/auth/register/` | Create account | Public, rate-limited |
| POST | `/auth/token/` | Sign in and obtain session tokens | Public, rate-limited |
| POST | `/auth/token/refresh/` | Refresh access token | Refresh token |
| POST | `/auth/token/blacklist/` | Revoke refresh token | Authenticated |
| GET | `/boxes/` | List own Boxes | Authenticated, owner scoped |
| POST | `/boxes/` | Create Box | Authenticated |
| GET | `/boxes/{id}/` | Retrieve own Box | Authenticated, owner scoped |
| PATCH | `/boxes/{id}/` | Update own Box | Authenticated, owner scoped |
| DELETE | `/boxes/{id}/` | Delete own Box | Authenticated, owner scoped |
| GET | `/notes/` | List own Notes | Authenticated, owner scoped |
| POST | `/notes/` | Create Note | Authenticated |
| GET | `/notes/{id}/` | Retrieve own Note | Authenticated, owner scoped |
| PATCH | `/notes/{id}/` | Update own Note | Authenticated, owner scoped |
| DELETE | `/notes/{id}/` | Delete own Note | Authenticated, owner scoped |
| GET | `/files/` | List own Files | Authenticated, owner scoped |
| POST | `/files/` | Upload File | Authenticated, max 5 MiB per file |
| GET | `/files/{id}/` | Retrieve own File metadata/download | Authenticated, owner scoped |
| DELETE | `/files/{id}/` | Delete own File | Authenticated, owner scoped |
| GET/POST | `/files/folders/` | List/create own folders | Authenticated, owner scoped |

## Deferred route families
Projects, tasks, workspaces, meetings, feedback, announcements, AI, student journey, study planning, designs, ideas and admin analytics remain in the repository for later phases. Their existence in the API router does not make them part of the MVP product promise. Do not expose unfinished modules in the MVP navigation.

## Error and pagination conventions
- Use 401 for unauthenticated requests, 403 for authenticated but unauthorized requests, 404 for resources outside the caller's scope, 400 for invalid input, 429 for throttling.
- Never reveal whether another user's resource exists.
- Paginate collections before allowing unbounded data growth.
- Validate ownership consistency for Box-linked Notes and Files.
