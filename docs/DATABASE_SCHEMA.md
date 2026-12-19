# Workspace Platform — Conceptual Database Schema

## 1. Purpose and status

This document defines the first conceptual data model. It is not yet a final migration specification. Exact column types, indexes, constraints and deletion behavior must be confirmed during implementation.

The model prioritizes stable resource identity, explicit ownership, authorization boundaries and the ability to reference a resource from multiple locations without duplicating it.

## 2. Modeling rules

1. Every resource has a stable primary identifier.
2. Ownership scope is explicit.
3. Authorship and access are stored separately from ownership.
4. Personal data is not implicitly visible to Workspaces.
5. Deleting a presentation or reference does not silently delete the underlying resource.
6. Shared data sources survive deletion of an individual block instance.
7. External resources are references; the provider remains authoritative for their content and permissions.
8. Authorization is evaluated server-side.

## 3. Identity and membership

### User
Represents an account.

Candidate attributes: id, email, password/authentication reference, status, created_at, updated_at.

### UserProfile
Contains optional profile and preference data associated with a User.

### Workspace
Represents a shared environment. Personal Space can be represented as a private scope associated with one user, rather than as an ordinary shared Workspace.

Candidate attributes: id, name, slug, workspace_type, created_by, created_at.

### WorkspaceMember
Associates a User with a Workspace.

Candidate attributes: id, workspace_id, user_id, role_id, status, joined_at.

Constraint: one active membership per user and Workspace.

### Organization
Optional higher-level entity that may own or govern multiple Workspaces. It is not required for the first MVP.

### Invitation
Represents a time-limited invitation to a Workspace or a specific resource, with inviter, target, role/scope, token hash, expiry and status.

## 4. Authorization

### Role
A named collection of permissions within a defined scope.

### Permission
A stable permission code such as `box.read`, `file.upload` or `task.update`.

### RolePermission
Associates roles with permissions.

### ResourceGrant
Optional explicit grant for a resource, principal and permission set. The exact grant model must be designed carefully to avoid conflicting or ambiguous rules.

The authorization service combines membership, role, explicit grants, resource scope and parent restrictions. It must default to denial when no valid grant exists.

## 5. Files and storage

### File
Represents the logical identity of a file.

Candidate attributes: id, owner_type, owner_id, created_by, name, mime_type, size_bytes, checksum, source_type, status, created_at, updated_at.

### StorageObject
Represents an internally stored binary object, including provider key, bucket/container, checksum, size and lifecycle status. Do not expose raw storage credentials or unrestricted object paths.

### ExternalFileReference
Represents a file hosted by an external provider.

Candidate attributes: id, provider, connection_id, external_item_id, display_name, mime_type, external_url, last_synced_at, status.

Provider tokens belong in a protected connection/credential store, not in ordinary file metadata.

### FileLocation
Associates a logical File with an internal StorageObject or an ExternalFileReference. Enforce valid source combinations.

### FileReference
Represents a placement or shortcut to a File inside a folder, Box, page or other supported context. Deleting this placement must not delete the File itself.

## 6. Boxes and content

### Box
A customizable workspace within a Personal Space or Workspace.

Current prototype implementation: each Box has a required `owner` foreign key to the authenticated Django user. Notes belong to a Box, so their access is inherited from the Box owner. Shared Workspace ownership and Box-level sharing are not implemented yet.

Candidate attributes: id, owner_scope_type, owner_scope_id, name, description, icon, theme, layout_mode, created_by, created_at.

### BoxMembership
Optional resource-level membership for a Box, where Box access is narrower than Workspace membership.

### Folder
A hierarchical folder belonging to an authorized scope. Parent-child relationships must prevent cycles and cross-scope leakage.

### Page
A note or content page belonging to a Box or another explicitly supported scope.

### BlockDefinition
Describes a reusable block type and its supported configuration schema.

### BlockInstance
Places a block in a Box and stores its configuration and layout. It references a data source where applicable.

### DataSource
Represents a dataset with an owner scope and access policy. It may be personal or Workspace-owned.

### DataSourceBinding
Associates a block instance or view with a DataSource.

### BlockRecord
Represents a record in a structured DataSource.

### DataSourceVersion
Stores version or revision metadata for data changes where required.

Deleting a BlockInstance must not automatically delete a shared DataSource or its records. Unlinking a source must preserve the source data.

## 7. Projects and tasks

### Project
Belongs to a Personal Space or Workspace and has a creator, name, description and status.

### ProjectMembership
Associates users with a project and optional project-specific permissions.

### Task
Belongs to a project or another explicitly supported scope. Candidate fields: id, title, description, status, priority, due_at, scheduled_start, scheduled_end, assignee_id, creator_id, parent_task_id, position, created_at, updated_at.

### TaskDependency
Represents a directed dependency between tasks. Prevent self-dependencies and detect cycles.

### TaskOccurrence
Optional occurrence record for recurring tasks. The recurrence series stores its rule; individual occurrences store their own status, dates and history. Completing one occurrence must not complete the entire series.

Recurrence implementation should be postponed until basic tasks are stable.

## 8. Calendar

### Calendar
Represents a personal, Workspace or project calendar with its own visibility policy.

### CalendarEvent
Represents a scheduled event with start/end, timezone, creator, scope and optional location/description.

### EventAttendee
Associates users with an event and stores response status.

### RecurrenceRule
Stores recurrence parameters for supported recurring events. Store timezone explicitly and define daylight-saving behavior.

## 9. Collaboration and activity

### CommentThread
A contextual discussion attached to a supported resource.

### Comment
A message within a CommentThread, with author, content and timestamps.

### Mention
Associates a comment with a mentioned user.

### Notification
A user-targeted notification with category, priority, read state and source reference.

### ActivityEvent
A user-visible event describing an action on a resource.

### AuditEvent
A security and governance record. Keep it conceptually separate from ordinary activity feed items; apply stricter access and retention rules.

## 10. Relationships overview

```text
User ----< WorkspaceMember >---- Workspace
  |                                  |
  |                                  +----< Box
  |                                  +----< Project
  |                                  +----< Calendar
  |
  +---- Personal Space
              |
              +---- Box ----< Folder
              |       |          |
              |       |          +----< FileReference >---- File
              |       +----< Page
              |       +----< BlockInstance >---- DataSource
              |
              +---- Project ----< Task
              
File ---- StorageObject (internal)
File ---- ExternalFileReference (external)
Resource ---- CommentThread ----< Comment
User ----< Notification
Resource ----< ActivityEvent
```

This diagram is conceptual; exact cardinalities and join tables will be formalized before migrations.

## 11. Deletion and lifecycle

Use explicit lifecycle states where immediate physical deletion would be unsafe. Distinguish:
- Removing a reference or placement.
- Archiving a resource.
- Soft deletion with a recovery window.
- Permanent deletion after authorization and retention checks.
- Provider-side deletion, which requires a separate explicit operation.

Shared resources require dependency checks before deletion. Account deletion must account for collective resources, ownership transfer, legal retention and backup expiry.

## 12. Indexing and performance

Add indexes based on actual query patterns, especially:
- Membership lookups by user and Workspace.
- Resource lookups by owner scope.
- Parent-child folder navigation.
- Tasks by project, assignee, status and due date.
- Notifications by user and read state.
- File names and metadata used by classic search.

Do not add speculative indexes without measuring query plans.

## 13. Next implementation artifact

Before creating production migrations, convert this conceptual model into an entity relationship diagram, decide exact ownership foreign-key patterns, define deletion policies and write permission-focused model tests.
