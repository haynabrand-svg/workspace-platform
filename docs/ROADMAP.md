# Product Roadmap

## Guiding approach

Deliver a small, coherent and reliable product before expanding its scope. Each phase must have working acceptance criteria. Future ideas are not commitments to implement immediately.

## Phase 0 — Product and technical foundations

- Product overview and architecture documentation.
- Conceptual data model and ownership rules.
- Security and permission principles.
- Repository conventions.
- Technology proof of concept.
- Development and test environments.

**Exit criteria:** the team can run the application locally, apply database migrations and execute automated tests.

## Phase 1 — MVP foundation

### Identity and spaces
- [x] Account registration and login (prototype: username/email registration, password login, JWT sessions).
- [x] Private Box ownership and per-user Notes isolation.
- [ ] Email verification, password recovery, rate limiting and MFA.
- [ ] Personal Space and Workspace membership.
- Personal Space.
- Workspace creation and membership.
- Basic roles and invitations.
- Server-side authorization.

### Organization
- Boxes.
- Folders and subfolders.
- Internal file upload, listing, preview where supported and download.
- Pages and notes.
- Basic Box layout and customization.

### Productivity
- Projects.
- Tasks, subtasks and priorities.
- Basic due dates and calendar view.

### Collaboration
- Resource sharing.
- Contextual comments.
- Basic notifications and activity history.

### Navigation and settings
- Classic keyword search across accessible resources.
- Account and profile settings.
- Basic privacy and session controls.
- Responsive web interface.

**Exit criteria:** an individual can organize personal work; a small team can collaborate in a Workspace; private data remains isolated; critical workflows have automated tests.

## Phase 2 — Usability, specialized spaces and collaboration improvements

- Specialized Box templates and layouts built on the same core Box model, rather than separate products:
  - Study Space: assignments, courses, revision plans and deadlines.
  - Creative Studio: design, painting, sketches, references and creative projects.
  - Business Space: structured data, sales, inventory, customers and simple dashboards.
  - Personal planning and other reusable layouts.
- Keep templates optional: users can still start with a blank Box and customize it.
- Validate each template with real user workflows before adding specialized features or complex data models.
- Full Messenger: direct messages, group conversations and channels.
- More complete calendar and reminders.
- Advanced activity and notification preferences.
- Better file previews and version history.
- Improved real-time updates.
- PWA and selected offline capabilities.

## Phase 3 — Integrations and extensibility

- Google Drive, Dropbox and OneDrive connections.
- Selective external file search and references.
- Advanced offline synchronization.
- Custom block creator.
- Controlled automation builder.
- More advanced Workspace and Organization administration.

## Phase 4 — Optional intelligent features

Only after the core platform is stable and only if the product direction still supports it:
- Contextual AI assistant.
- Semantic search.
- AI Studio and custom assistants.
- Supervised agents and approved actions.

AI functionality must be optional, permission-aware, auditable and subject to clear usage limits. The core product must remain fully usable without it.

## Explicit non-goals for the MVP

- Microservices.
- Multi-agent AI.
- Complex automation engine.
- Native mobile applications.
- Enterprise billing suite.
- Full offline-first collaboration.
- Every possible third-party integration.

## Prioritization rule

Prioritize work that:
1. Enables a complete user workflow.
2. Protects data and permissions.
3. Reduces architectural rework.
4. Can be tested and maintained by a small development effort.

Do not add a feature merely because it is technically interesting.
