# Deployment guide (first prototype)

This guide describes a private-by-default test deployment of the current two-service application. It is intended for a small prototype test, not production use with sensitive or important data.

## Services

Deploy three Railway services from this repository:

1. **PostgreSQL**: add a Railway PostgreSQL database.
2. **Backend**: deploy the `backend/` directory as a service. Railway uses `backend/Procfile` to run migrations and Gunicorn.
3. **Frontend**: deploy the `frontend/` directory as a separate service. Use the existing `npm run build` and `npm run start` scripts.

Set each application service's root directory to its respective folder. Do not deploy the repository root as one Next.js service.

## Backend variables

Configure these variables on the Backend service:

- `DJANGO_DEBUG=false`
- `DJANGO_SECRET_KEY`: generate a long, random secret and store it only in the hosting provider's secret-variable manager.
- `DJANGO_ALLOWED_HOSTS=backend.railway.internal`
- `DB_ENGINE=postgres`
- `POSTGRES_DB`: reference the PostgreSQL service's database name.
- `POSTGRES_USER`: reference the PostgreSQL service's username.
- `POSTGRES_PASSWORD`: reference the PostgreSQL service's password.
- `POSTGRES_HOST`: reference the PostgreSQL service's private host.
- `POSTGRES_PORT`: reference the PostgreSQL service's port.
- `PORT=8000`

The Backend service should remain private. The frontend server calls it over Railway's private network.

## Frontend variables

Configure this variable on the Frontend service:

- `API_BASE_URL=http://backend.railway.internal:8000`

Generate a public domain for the Frontend service. Do not expose the Backend service publicly unless there is a specific, reviewed need.

## First deployment checks

1. Wait for the Backend and Frontend builds to finish.
2. Confirm the Backend health endpoint returns JSON with status `ok` at `/api/v1/health/` using its private network route or provider health checks.
3. Open the Frontend public URL.
4. Register a test account with a unique username and email.
5. Create a Box, add a note, edit it, then delete it.
6. Register a second test account and confirm it cannot see the first account's Box or notes.
7. Log out, log back in and verify that the session refresh works.

## Important limitations

- Use test data only. Do not store confidential, financial, medical or otherwise sensitive information.
- Email verification, password reset, rate limiting, MFA, backups and a full security review are not implemented.
- The current registration flow does not verify email ownership.
- Confirm PostgreSQL backups and retention settings before relying on stored data.
- Keep the deployment in testing until the full browser journey and cross-account isolation have been verified.
