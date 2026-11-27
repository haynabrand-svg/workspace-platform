# Workspace Platform — Project Overview

## 1. Product summary

Workspace Platform is a digital work environment that brings together file organization, notes, projects, tasks, planning and collaboration. Users organize their work in customizable spaces called **Boxes** and can work in a personal space or in one or more shared Workspaces.

The platform is not intended to physically copy every resource into one storage system. It should also be able to organize references to files stored by supported external providers.

## 2. Vision

Provide a flexible, understandable and reliable environment in which individuals, teams and organizations can organize information and get work done from one interface.

## 3. Intended users

- Individuals.
- Students and professionals.
- Small and medium-sized teams.
- Companies and organizations.
- Associations, classes and other groups.

The first release uses one core product model for individuals and teams. A user may have a private Personal Space and belong to multiple Workspaces.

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
