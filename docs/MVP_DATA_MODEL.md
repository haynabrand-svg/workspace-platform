# CampusFlow MVP data model

The first release targets a **small logical core of 6 tables**. Framework-managed authentication/session tables are infrastructure and are not counted as product-domain tables. This is a target for the MVP schema, not a statement that every legacy table has already been removed from the current database.

## Core tables

| Table | Key fields | Relationship |
|---|---|---|
| `auth_user` | id, username, email, password_hash, is_active, date_joined | One student account owns Boxes, Notes and Files |
| `box` | id, owner_id, name, description, color, created_at, updated_at | owner → auth_user |
| `note` | id, owner_id, box_id nullable, title, content, created_at, updated_at | owner → auth_user; optional Box |
| `file_folder` | id, owner_id, name, parent_id nullable, created_at | owner → auth_user; optional self-parent |
| `file_asset` | id, owner_id, folder_id nullable, box_id nullable, original_name, content_type, size, storage_key, created_at | owner → auth_user; optional folder and Box |
| `password_reset_token` | id, user_id, token_hash, expires_at, used_at | user → auth_user; add only with secure recovery implementation |

Django's built-in password hashers are used; passwords are never stored in plaintext. Authentication tokens, rate-limit cache and framework tables are infrastructure concerns. If password recovery is not enabled, the reset-token table is not created until that feature is implemented.

## Relationships

```mermaid
erDiagram
  USER ||--o{ BOX : owns
  USER ||--o{ NOTE : owns
  USER ||--o{ FILE_FOLDER : owns
  USER ||--o{ FILE_ASSET : owns
  BOX o|--o{ NOTE : contains
  BOX o|--o{ FILE_ASSET : groups
  FILE_FOLDER o|--o{ FILE_FOLDER : parent_of
  FILE_FOLDER o|--o{ FILE_ASSET : contains
  USER ||--o{ PASSWORD_RESET_TOKEN : receives
```

## Access rules
- Every Box, Note, Folder and File belongs to exactly one student account.
- Every list, retrieve, update and delete query is filtered by the authenticated owner on the server.
- A Note or File linked to a Box must have the same owner as that Box.
- A user cannot guess another user's numeric ID and retrieve their data.
- File download is authorized on every request; storage keys are never public URLs.
- Shared access, role/grant tables and organization scopes are deferred.

## Migration note
The current prototype contains additional models and foreign keys for projects, workspaces and other modules. This diagram defines the intended MVP core, not permission to drop those tables. Before removing legacy models, inventory production data, create backups, write reversible migrations and run cross-user access regression tests.
