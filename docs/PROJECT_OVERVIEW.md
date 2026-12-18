# Workspace Platform — Project Overview

## 1. Product summary

Workspace is a collaborative work environment for **students and communities**. It helps student groups, clubs, associations and project teams bring people, ideas and shared work together, then turn that work into visible progress. Members organize resources in customizable spaces called **Boxes** and collaborate inside shared Workspaces while keeping their personal space private.

Workspace brings together essential building blocks—shared spaces, notes, files, projects, tasks and lightweight coordination—without requiring a group to manage its work across several disconnected tools. It can also organize references to files stored by supported external providers.

## 2. Vision

Help students and community teams move from scattered ideas and conversations to organized, shared projects—with clear responsibilities, accessible information and visible progress. The product should feel simple enough for a first-time student group and structured enough to support a community as it grows.

## 3. Intended users

**Primary audience for the first release**
- Student project groups and study groups.
- Student clubs, societies and associations.
- Youth and community organizations.
- Small volunteer teams coordinating shared initiatives.

**Later expansion**
- Independent individuals and professionals.
- Startups and small businesses.
- Larger organizations and institutions.

The first release uses one core product model, but onboarding, examples and initial templates should be designed around the primary audience. A user may have a private Personal Space and belong to multiple Workspaces.

## 3.1 Positioning and product promise

**Positioning statement:** Workspace is the shared home for student groups and communities to organize ideas, coordinate people and move projects forward.

**Core promise:** Bring people, ideas and projects together—and make progress visible.

Workspace should not compete by matching every feature in Notion, Google Workspace, Slack or Microsoft Teams. Its first-release opportunity is a coherent, approachable workflow for groups that need structure without enterprise complexity:

1. Create a shared home for a class, club, association or project team.
2. Invite members with clear roles and keep personal content private.
3. Collect ideas and working notes in context.
4. Turn agreed work into assigned tasks with owners, statuses and dates.
5. Review activity and progress without chasing updates across separate tools.

**Product principles for this audience**
- Easy to start: a group should reach its first useful shared action quickly.
- Inclusive by default: clear language, responsive layouts and low-friction contribution.
- Privacy by design: private spaces remain private; shared access is explicit.
- Lightweight structure: templates guide users but never lock them into a rigid workflow.
- Useful without AI: the core workflow must not depend on paid AI services.
- Cost-conscious: prioritize features that can be delivered and operated sustainably.

**Initial use cases**
- Study Group: shared notes and resources, revision tasks and upcoming deadlines.
- Student Club: event/project planning, member responsibilities and announcements.
- Community Project: idea collection, task ownership, files and progress tracking.

These are templates over the same Workspace, Box, Project and Task foundations—not separate products or special permission systems.

## 4. Core concepts

### Personal Space
A private environment belonging to one user. Its content is not automatically visible to any Workspace.

### Workspace
A shared environment for a team, class, association or company. Membership and permissions determine access.

### Organization
An optional higher-level structure for managing multiple Workspaces and organization-wide policies. Advanced organization management is not required for the first MVP release.

### Box
A customizable workspace within a Personal Space or Workspace. A Box can contain folders, file references, pages, tasks, project views and configurable blocks.

### Folder
A conventional hierarchical container for organizing files and folders.

### Page
A content space for notes and structured information.

### File
A resource with a stable identity and metadata. It may be stored internally or represented by an external provider reference.

### Block
A visual or functional component placed inside a Box. In the MVP, only a controlled set of predefined block types is required.

## 5. Product modules

- Home / My Space.
- File Manager.
- Boxes.
- Pages and Notes.
- Projects and Tasks.
- Basic Collaboration: invitations, sharing, permissions and comments.
- Classic Global Search.
- Account and Settings.
- Basic Calendar, Notifications and Activity Center.

## 6. File storage model

The platform supports three modes:

1. **Internal** — files uploaded to platform-managed storage.
2. **External reference** — metadata and a secure reference to a file held by a connected provider.
3. **Hybrid** — internal files and external references appear together.

Removing a reference must not delete the original external file. Provider permissions and revocation must be respected.

## 7. MVP boundaries

The MVP should deliver a coherent and usable workflow, not every planned capability.

Included:
- Authentication and account settings.
- Personal Space and Workspaces.
- Server-enforced permissions.
- Boxes, folders, files and pages.
- Projects, tasks and basic planning.
- Basic sharing, invitations and comments.
- Classic keyword search.
- Basic notifications and activity history.
- Responsive web interface.

Deferred:
- AI Assistant, AI Studio, agents and semantic AI search.
- Full Messenger with channels and threaded conversations.
- Advanced real-time collaborative editing.
- Advanced offline-first synchronization.
- External cloud-drive synchronization.
- Advanced automation and custom block creator.
- Native mobile applications.
- Complex billing and enterprise administration.

## 8. Future specialized Box experiences (after the first release)

The first release will provide the general-purpose Box foundation. Specialized experiences are planned for a later version and are not part of the current implementation scope.

These should be optional templates and layouts built on the same Box foundation, not disconnected products:

- **Study Space:** assignments, courses, revision schedules, deadlines and study resources.
- **Creative Studio:** design, painting, drawing, inspiration boards and creative project resources.
- **Business Space:** structured business data such as sales, inventory, customers and simple dashboards.
- **Personal / Project Space:** adaptable organization for personal goals and ongoing projects.

Users should be able to choose a template or start with a blank Box. Specialized tools should be introduced progressively, based on validated needs. A template must not automatically grant access to private data or change resource ownership.

## 9. Product principles

- Privacy by default.
- Clear ownership and permission boundaries.
- Stable identity for resources.
- No silent destructive actions.
- Progressive disclosure rather than overwhelming interfaces.
- Accessible and responsive design.
- Modular implementation without premature distributed-system complexity.
- No AI dependency in the core product.

## 9. Success criteria for the MVP

A user should be able to create an account, organize personal resources, create a Box, add folders and pages, manage a project and its tasks, search their accessible content, and share selected resources with another authorized user.

A team should be able to create a Workspace, invite members, assign roles, collaborate on shared resources and keep personal data separate.

## 10. Development strategy

Define the data model and access rules before implementing dependent interfaces. Build one vertical slice at a time, test it, document the decisions and then proceed to the next module.
