# Product Roadmap

## Guiding approach

Deliver a small, coherent and reliable product before expanding its scope. Each phase must have working acceptance criteria. Future ideas are not commitments to implement immediately.

## CampusFlow student journey expansion

The current product direction combines the original collaborative workspace with a student journey layer. These are connected areas of one platform, not separate applications.

### Available in the current prototype
- [x] Student profile and explainable opportunity matching.
- [x] Curated opportunity catalogue across university programmes, scholarships, internships, summer programmes, competitions and volunteering.
- [x] Search by country, city, field, programme year, duration, funding, scholarship basis, delivery format and pay/expense arrangement.
- [x] Opportunity detail pages with official sources, eligibility and verification labels.
- [x] Staff-only catalogue curation and source re-verification safeguards.
- [x] Candidate-led application tracker and editable CV/statement drafts with PDF/DOCX export.
- [x] Opt-in AI Provider Centre with encrypted user credentials, provider adapters, per-request consent and usage summaries.
- [x] Project task assignment, member roles, progress and in-app due-soon/overdue reminders.
- [x] Design Studio template/format previews and image upload from Files.

### Next priorities
- [ ] Expand the catalogue through verified official feeds and direct institution partnerships; never imply complete worldwide coverage.
- [ ] Add institution-confirmed data only when direct evidence or a written agreement exists.
- [ ] Improve AI assistance for study support and candidate-owned document review, with per-action consent and no automatic application submission.
- [ ] Add email/push reminders and notification preferences.
- [ ] Improve the personal portfolio and structured CV/statement editor.
- [x] Add a monthly academic calendar view for dated classes, study sessions and deadlines.\n- [ ] Add recurring classes, a full weekly timetable and study goals to School Life.
- [ ] Complete end-to-end testing with student and staff accounts, privacy review and accessibility/mobile checks.

## Student and community product strategy

The first market focus is student groups, clubs, associations and youth/community project teams. Keep the underlying platform general, but prioritize workflows and examples for this audience. Do not expand the scope merely to imitate broad productivity suites.

### The first complete user journey

A group creates a shared Workspace → invites its members → creates a project or Box → captures shared ideas and notes → turns agreed work into tasks with owners and due dates → reviews activity and progress.

A release is not successful merely because each module exists independently. The journey above must work end to end with correct permissions and understandable empty, loading and error states.

### Prioritized capabilities

**P0 — required for a useful student/community MVP**
- [x] Personal Space and shared Workspace are distinct; private content is never exposed by membership alone. Server-side query scoping and cross-account permission tests cover Boxes, Projects, Notes, Pages and Files.
- [x] Create a shared Workspace and invite members; support owner/admin/member roles, one-use invitation links, expiry and revocation. Email delivery is deliberately not required for this first version.
- [x] Create shared Boxes and Projects with server-enforced membership and resource permissions; tasks, Notes, Pages and Files inherit access through their shared Box or Project.
- [x] Create, assign tasks to Workspace members, update and complete tasks with status, priority and due date. Personal project tasks remain assignable only to their owner.
- [x] Link Notes and Files to the relevant Box or Project so shared members can work with the same resources.
- [ ] Show useful activity history and in-app notifications for invitations and task-relevant changes.
- [ ] Verify the main journey on at least two separate devices. Automated cross-account API tests are in place; manual device testing remains.

**P1 — differentiators after the core journey works**
- [x] A lightweight Ideas & Decisions board for a shared Workspace: members can submit ideas and comment; owners/admins can record decisions (discussing, accepted, changes requested or declined); accepted ideas can be converted once into tasks in a Project from the same Workspace. API permission and conversion tests are in place.
- [ ] Starter templates: Study Group, Student Club and Community Project. Templates preconfigure Boxes, suggested pages and task views; users can edit or start blank.
- [ ] Member-friendly onboarding that explains where to put information and what is shared before the first contribution.
- [ ] Basic calendar/reminders for project and study deadlines.
- [ ] Accessible mobile layouts and efficient low-bandwidth interactions.

**P2 — only after user evidence**
- [ ] More advanced collaborative editing, group chat/channels and meeting follow-through.
- [ ] External drive integrations, advanced automation and AI features beyond the current opt-in text assistant.
- [ ] Organization-level administration, advanced analytics and billing.

### What not to prioritize now

Do not build a full messenger, complex enterprise administration, autonomous AI workflows, a custom block builder or deep third-party integrations before the core student and team workflows are reliable. Avoid creating separate products or data models for each template.

### Early validation metrics

Track behavioral measures rather than vanity sign-up counts:
- Activation: percentage of new groups that create a Workspace and invite at least one other member.
- Time to first collaboration: time from Workspace creation to the first shared note or assigned task.
- Core-loop completion: percentage of new groups that create a project, assign a task and update its status.
- Retained collaboration: groups with at least two contributing members in a later week.
- Trust and usability: invitation success, permission-related errors and user-reported friction.

Set numeric targets only after observing a first cohort; do not invent baseline conversion rates.

## Current product experience backlog

This is the working sequence for improving the existing prototype. It complements the broader release phases below; it does not replace their security and MVP requirements.

1. [x] **Overview as a control center** — show useful counts, recent content, activity and clear entry points. Dashboard widgets (welcome, each summary metric, recent Boxes, Notes, Pages, activity, and each module shortcut) can be independently shown, hidden and reordered; preferences persist locally and sync to the signed-in account across devices. Older saved grouped-layout choices are migrated to the corresponding new widgets.
2. [ ] **Cross-module connections** — make relationships between Boxes, Projects, Pages, Notes and Files visible and navigable in both directions. Reuse existing relationships where possible; add new relationships only when a real workflow requires them.

   - [x] Attach Files to a Box and/or Project during upload.
   - [x] Show Project-linked Files in the Projects workspace.
   - [x] Show Box-linked Projects and Files in the Box detail view.
   - [x] Add direct, contextual navigation to the exact linked Project, Page, Note and File preview, including files nested in folders.
   - [x] Show a Project’s Box-linked Pages and Notes directly in the Project overview, with exact links. Keep the Box as the shared organizing relationship for now; add direct Project links only if a distinct workflow requires them.
3. [x] **Global search** — authenticated search across Boxes, Projects, tasks, Pages, Notes, Files and folders, with content-type filters, owner-scoped server queries and contextual links that open the exact Box, Project, task, Page, Note, file preview or folder. Keyboard shortcuts and richer result previews remain future refinements.
4. [x] **Quick Capture** — global floating action available on authenticated pages; create Notes (optionally linked to a Box) or Tasks (linked to a Project, with priority and due date).
5. [x] **Activity Timeline (first version)** — record create, update and delete events for Boxes, Projects, Tasks, Notes, Pages, Files and folders; show the latest 12 owner-scoped events on Overview with contextual links. History starts when this feature is deployed; older actions are not reconstructed.
6. [x] **Focus Mode (first version)** — provide a persistent, accessible toggle across authenticated pages that hides the sidebar and expands the current work area. The preference is stored locally and syncs to the signed-in account.
7. [x] **Personalization (appearance, first version)** — let users customize each authenticated page independently with color presets, custom background/accent colors and an optional HTTPS background image. Preferences persist locally per page, sync to the signed-in account and can be reset. Overview widgets and module-page sections can be independently shown/hidden and reordered with account-synced preferences. Pointer-based drag controls support touch, pen and mouse, with keyboard and arrow alternatives.
8. [ ] **Intelligent drag-and-drop** — make moving or linking resources between modules clear, preserve relationships, and confirm destructive actions.
   - [x] First cross-module workflow: drag a file onto a Project card to link it, with an accessible Project selector as a touch/keyboard alternative.
   - [x] Allow file-to-Project relationship updates through an authenticated, owner-checked API; add tests for valid and cross-account linking.

### Collaboration follow-through (currently parked)

- [ ] **Meeting follow-through** — once Meetings can be tested with a second device, connect meeting outcomes to Notes, Tasks, Projects and Files. A meeting should be able to produce follow-up work without duplicating information.
- [ ] Resume end-to-end invitation, audio, video and device testing before adding more meeting features.



### Appearance customization follow-through

- [x] Extend appearance preferences beyond header/accent colors: background, surfaces, primary and secondary text, borders, corner radius and depth.
- [x] Add workspace-wide presets including light and dark palettes, plus per-page overrides.
- [x] Add minimal, soft-depth, glass and 3D visual styles.
- [x] Apply theme tokens to shared page backgrounds, surfaces, text, borders, controls and card treatments across workspace modules; continue checking specialized components as they evolve.
  - [x] First shared-component pass: route common form fields, labels, secondary metadata, focus rings and navigation hover states through theme tokens.
  - [x] Review the main empty states, rich-text editor chrome, file-preview and Quick Capture dialogs, customization panels, focus controls and responsive navigation; preserve explicit semantic colors for success, warning and error states.
- [x] Add a live visual preview and allow users to save named custom themes.
- [ ] Verify cross-device theme synchronization with two signed-in devices and accessibility contrast using real rendered pages.\n  - [x] Serialize account-preference writes to prevent rapid theme changes from saving out of order.\n  - [x] Add live WCAG normal-text contrast feedback for page background and card surfaces.
- [x] Upload a background image directly from the device and apply it to the selected page; store it in the private Files library.
- [x] Add an adjustable image overlay so uploaded backgrounds remain visible instead of being heavily washed out.
- [x] Provide a custom six-role palette with visual color pickers and exact HEX inputs.
- [x] Allow JavaScript in HTML file previews inside an isolated iframe sandbox so interactive HTML prototypes can render without gaining same-origin access.

### Meeting reliability follow-through

- [ ] Desktop Meeting Rooms loading failure: investigate the black screen / unreachable-page report when the user is ready to reproduce it. Do not treat a successful deployment or clean logs as proof that this is fixed.
- [ ] Audio quality: retest echo cancellation, noise suppression and gain control with separate devices before marking the sound issue resolved.

## Design Studio implementation status (prototype/foundation)

- [x] Dedicated design-document model with ordered pages, format dimensions and revision version.
- [x] Authenticated API for private and Workspace-linked designs, with membership checks and owner-only deletion.
- [x] Validated page/element payloads, bounded dimensions, HTTPS-only image URLs and color validation.
- [x] Browser editor for text, shapes, circles, lines and image URLs; move, resize, rotate, duplicate and reorder elements.
- [x] Multiple pages with add, duplicate and delete controls.
- [x] Starter layouts: blank, event flyer, social post, project poster, CV and presentation cover.
- [x] PNG and SVG export for the current page; print-to-PDF view for all pages.
- [x] Insert supported images directly from the existing Files library using authenticated preview URLs; file permissions and storage limits remain enforced by the Files API.
- [x] Bounded undo/redo history for Design Studio edits, including grouped pointer-drag changes.
- [ ] Keyboard shortcuts, alignment guides, richer typography and template gallery.
- [ ] Browser/device interaction and export fidelity checks beyond CI.

## Student Studio — creative suite (new product track)

Student Studio is a creative workspace, not only a whiteboard. Keep three distinct modes with shared assets and a consistent project/file workflow:

- **Whiteboard** — freeform thinking, sticky notes, diagrams, connectors and collaborative idea mapping.
- **Presentation** — a slide-based editor with slide ordering, text, images, shapes, charts, speaker notes, presenter view, and export. The current prototype supports basic slides and browser print-to-PDF; PPTX export, richer media, transitions and presenter controls remain future work.
- **Design** — a Canva-like freeform composition editor for posters, flyers, social posts, CVs, covers, infographics and classroom materials. Users should be able to start from a blank canvas or template, choose a page size, add/edit text, images, shapes and backgrounds, align/distribute/layer elements, duplicate pages, and export a usable image or PDF.

### Design editor acceptance criteria
- [ ] Create a design from a blank canvas or a template with a selected format (A4, presentation, social post, custom dimensions).
- [ ] Add, select, move, resize, rotate, duplicate, layer and delete text, image and shape elements.
- [ ] Edit typography, colors, borders, fills, opacity and alignment with accessible controls.
- [ ] Support multiple pages and reusable project assets.
- [ ] Autosave safely with revision checks; never silently overwrite another member's work.
- [ ] Export at least PNG and PDF with predictable page dimensions.
- [ ] Keep personal designs private unless explicitly attached to a shared Workspace.
- [ ] Add template packs for student presentations, event flyers, club announcements, project posters, CVs and infographics.
- [ ] Test keyboard/touch interactions, mobile responsiveness, export fidelity and multi-member access.

### AI provider centre (separate track)
- [ ] Let each user connect their own supported provider credentials (initial candidates: OpenAI, Anthropic and Google Gemini).
- [ ] Encrypt credentials at rest using a dedicated encryption key supplied through the server environment; never return full credentials to the browser or log them.
- [ ] Provide connect, verify, mask, rotate and disconnect flows.
- [ ] Route requests through a provider-neutral server adapter and expose clear provider/model errors and usage/cost caveats.
- [ ] Require explicit user selection before sharing workspace content with an AI provider; do not silently attach files, notes or boards.
- [ ] Keep the core product usable when no provider is connected. API usage may incur charges with the provider; a consumer subscription is not automatically API credit.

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
- [x] Personal Space and Workspace membership.
- Personal Space.
- [x] Workspace creation and membership.
- [x] Basic roles and invitations (shareable one-use links; email integration deferred).
- [x] Server-side authorization for shared Workspace resources.

### Organization
- Boxes.
- Folders and subfolders.
- Internal file upload, listing, preview where supported and download.
- Pages and notes.
- Basic Box layout and customization.

### Productivity
- [x] Projects and shared project membership.
- [x] Tasks, subtasks, priorities, due dates and assignment to Workspace members.
- [ ] Basic calendar view.

### Collaboration
- [x] Resource sharing through Boxes and Projects, including Notes, Pages and Files.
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
  - **Study Space:** assignments, courses, revision plans, deadlines and study resources.
  - **Creative Studio:** design, painting, sketches, inspiration boards and creative project resources.
  - **Business Space:** structured data, sales, inventory, customers and simple dashboards.
  - **Personal / Project Space:** adaptable organization for personal goals and ongoing projects.
- Keep templates optional: users can still start with a blank Box and customize it.
- Validate each template with real user workflows before adding specialized features or complex data models.
- Full Messenger: direct messages, group conversations and channels.
- More complete calendar, reminders and recurring planning.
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


## Newly requested user-facing features

These requests are now part of the product backlog. They are not considered shipped until the API, interface, privacy controls and automated tests are implemented and verified.

### Voice Notes and transcription
- [x] Add a first Voice Note capture flow inside Notes: record, stop, preview/replay and discard before saving. Pause/resume and Quick Capture integration remain future refinements.
- [x] Save the original audio as a private, owner-scoped file and link it to the resulting Note; deleting the Note also deletes its linked recording.
- [x] Offer browser-native speech-to-text with editable transcription in supported browsers; unsupported-browser handling is present. Timestamps and a stronger incomplete-transcription indicator remain future refinements.
- [ ] Keep audio recording and transcription optional; request microphone permission only after an explicit user action.
- [x] Use browser-native speech recognition as the no-additional-cost first option (French, English, Arabic and Chinese choices). Support and processing behavior vary by browser; no paid transcription provider is used.
- [x] Deleting a Note removes its linked private recording. Dedicated retention settings remain future work.

### Product announcements by email
- [x] Create the administrator-only API foundation for release announcement drafts with subject, message, release date, validation and draft editing.
- [x] Add a staff-only interface to create, edit and preview saved drafts; previews are explicitly marked as unsent.
- [ ] Send announcements to verified, opted-in user email addresses; provide notification preferences and unsubscribe controls for non-essential product announcements. No recipient selection or sending endpoint exists yet.
- [ ] Use queued, rate-limited delivery with retry handling, delivery status and audit records. Never expose recipient lists to other users.
- [ ] Configure a verified sender and email transport before enabling live sending. Do not claim emails are sent until a provider is configured and delivery is tested. Avoid introducing a paid dependency without approval.

### Suggestions and complaints
- [x] Add a clearly accessible Suggestions & Feedback area where signed-in users can submit a suggestion, bug report, complaint or other message.
- [x] Allow a category, short title and description; validate and limit input size. Optional contact/follow-up preference remains future work.
- [x] Keep submissions private to the author and authorized staff. Users cannot browse other users' submissions.
- [ ] Add an administrator workflow to review submissions, update status (new, reviewing, planned, resolved, declined) and respond safely. The first version currently records new submissions and provides staff-only read access.
- [x] Add a per-user submission throttle (5 per hour); arbitrary file uploads are not accepted.
- [ ] Add stronger spam controls and a restricted audit history.

### Security and user protection — strengthened priority
- [ ] Audit every API endpoint for authenticated access, owner-scoped querysets and cross-account object access; add negative tests for every resource type.
- [ ] Complete a production security review of trusted proxy/IP handling, HTTPS, secure cookies, allowed hosts, CORS/CSRF boundaries and secret management.
- [x] Default Django DEBUG to false when the environment variable is absent; add frame-denial, content-type, referrer and production HSTS headers.
- [ ] Move authentication throttling to a shared cache before scaling to multiple backend replicas; verify IP identification behind the Railway proxy.
- [x] Add one-time, 24-hour email verification links with a per-account request throttle; SMTP configuration is still required to send links.
- [ ] Add secure password recovery, session/device management and optional MFA with recovery codes.
- [ ] Add security event logging for authentication failures, password changes, session revocation and administrative actions without logging passwords, tokens or sensitive content.
- [ ] Apply least-privilege administrator permissions, protect administrative actions, and keep user feedback and announcement data private.
- [ ] Add file upload validation, size/type limits, private access checks and tests against cross-user file retrieval.
- [ ] Do not weaken account security for convenience; security-sensitive actions should require recent authentication or explicit confirmation.

## No-cost AI connector exploration (deferred)

- [ ] Keep the platform architecture provider-neutral so a future connector can support MCP (Model Context Protocol) without coupling core workspace features to one AI provider.
- [ ] Do not purchase API credits, add paid AI subscriptions, or introduce a paid hosting dependency for this phase. Revisit only when a genuinely no-additional-cost route is available and the user explicitly chooses to proceed.
- [ ] If implemented later, begin with user-authorized, read-only access; require confirmation for any write action; scope access to the signed-in user's resources; and keep an audit trail.
- [ ] Treat ChatGPT, Claude and Gemini as separate optional clients with their own account eligibility and terms. Existing consumer subscriptions must not be assumed to include API usage.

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


### Feedback routing and personal progress dashboard
- [x] Add a staff-only feedback inbox for suggestions, complaints and bug reports.
- [x] Allow authorized staff to update case status and send private in-app replies to the original submitter.
- [x] Show support replies in the user's submission history and expose the admin inbox only to staff in the feedback area.
- [x] Add real dashboard metrics for accessible projects and tasks: total, completed, in progress, overdue and completion percentage.
- [ ] Add explicit notifications when staff reply or a feedback status changes.
- [ ] Add an admin audit trail and configurable assignment to individual support staff.

### Student Studio — whiteboard and presentations
- [ ] Create a dedicated Studio area with persistent, user-owned and Workspace-shared documents.
- [ ] First release: collaborative canvas with text, shapes, connectors, sticky notes and simple diagrams.
- [ ] Add presentation mode with slides, reusable layouts, text and media placement, speaker notes and export.
- [ ] Add chart blocks driven by editable tabular data; support basic bar, line and pie charts.
- [ ] Support safe import/export workflows (initially PDF and common image formats; evaluate PPTX interoperability separately).
- [ ] Add permissions, autosave, version history and low-bandwidth-friendly editing before advanced real-time collaboration.

### Multi-provider AI connections
- [ ] Design a provider-neutral integration layer for ChatGPT, Claude, Gemini and additional compatible providers.
- [ ] Let users connect their own provider credentials securely; never expose secrets to the browser or other Workspace members.
- [ ] Start with opt-in, read-only context selection; clearly show which notes/files/projects are shared with each provider.
- [ ] Require confirmation before AI-generated content is written back or actions are taken.
- [ ] Show provider availability, usage limits and potential API costs transparently; do not assume consumer subscriptions include API credits.
- [ ] Keep all core Workspace and Studio workflows usable without AI.


## Student Studio — first prototype

- [x] Persistent personal and Workspace-linked boards.
- [x] Board access restricted to the owner or members of the linked Workspace.
- [x] Initial visual canvas with sticky notes, text blocks, rectangles, circles and connectors.
- [x] Explicit save, board listing and owner-controlled deletion.
- [x] API validation for supported object types, text length, coordinates and board size.
- [x] Shared-board refresh polling (5-second interval) and revision checks to prevent stale saves overwriting a teammate's work.
- [ ] Live multi-user presence, cursors and conflict-safe simultaneous object editing.
- [ ] Rich diagram connectors, grouping, resize handles and undo/redo.
- [x] Basic multi-slide presentation editor with slide titles, body text and speaker notes.
- [x] Browser print layout for saving a slide deck as PDF.
- [ ] Rich slide layouts, themes, media, charts and PPTX export.
- [ ] Export to PDF and evaluate PPTX export.
- [ ] Charts backed by editable data.

The current Studio includes a visual board and a basic slide editor. Shared boards refresh after a member saves (within the polling interval), and revision checks reject stale writes. This is not live simultaneous editing: members should coordinate while editing the same objects until presence, cursors and conflict-aware merging are implemented. Slide decks can be printed or saved as PDF through the browser; PPTX export is not implemented.


## CampusFlow — connected student journey direction

The product direction is to evolve the current workspace into **CampusFlow: a personal student workspace, from school life to future opportunities**. Do not implement five isolated products. Reuse the existing account, personal/shared spaces, Boxes, Projects, Tasks, Notes, Pages and Files wherever they fit, and introduce new data models only for workflows that cannot be represented cleanly by existing entities.

### First target cohort

For the first MVP, prioritize **high-school students preparing for university**, especially those comparing institutions, organizing application requirements and deadlines, and looking for scholarships or programs. Keep the architecture extensible to university students, but validate the initial experience with this first cohort before broadening the product. The primary end-to-end journey is: organize schoolwork → shortlist universities → track applications and documents → save relevant opportunities → turn projects and achievements into a portfolio.

### Five connected areas

- **School Life** — course and academic-item planner is available; a full timetable/calendar, recurring classes and study goals remain planned.
- **Application Center** — university shortlist, application deadlines, required documents, application statuses and essay/interview preparation. Planned; not yet represented as a complete module.
- **Opportunity Radar** — save and track scholarships, internships, competitions and programs. Planned; discovery/search automation is explicitly later work.
- **Team Workspace** — shared workspaces, collaborative projects, tasks, teammates, deadlines and blockers. Build on existing Shared Workspaces, Projects, Boxes and Tasks.
- **Personal Portfolio & Projects** — personal projects, skills, experiences, research and achievements. Partially supported by existing Projects, Pages and Files; profile and portfolio presentation need definition.

### Product experience and onboarding

- [x] Add an in-app page-by-page User Guide describing the current prototype areas, their purpose and first useful actions.
- [x] Explain the planned CampusFlow areas separately from features already available; do not imply planned modules are shipped.
- [x] Link the guide from the main navigation and Design Studio.
- [ ] Add a concise purpose subtitle to every dashboard/module card and important workspace panel; labels should explain the job-to-be-done, not just repeat the page name.
- [ ] Add contextual empty states with a clear first action for each major page.
- [ ] Add a first-visit walkthrough that can be skipped and reopened from the guide.
- [ ] Validate labels and first-run guidance with students who have not seen the product before.

### MVP sequencing and scope control

1. Make the current workspace understandable and reliable: navigation, guide, page subtitles, contextual empty states, and a complete first-time journey.
2. Extend the connected student record foundations (institution records, application requirements, academic calendar and study goals) without duplicating the task system.
3. Add saved opportunities with eligibility notes, deadlines and status tracking; defer global automated discovery.
4. Improve portfolio presentation by reusing project, page and file assets.
5. Polish shared team workflows and cross-area links so a task, achievement or project can be referenced from the relevant student journey.

The first hackathon MVP should not attempt to ship all five areas in full. Select the first cohort and the highest-value connected journey before committing to the full module scope.
