# Student Studio — Creative Suite Specification

## Product intent

Student Studio should help students and community teams think, design and communicate in one place. It contains three related but distinct work surfaces:

1. **Whiteboard** for exploratory thinking and spatial collaboration.
2. **Presentation** for linear storytelling and presenting.
3. **Design** for page-based visual composition, similar in workflow to a lightweight Canva editor.

The suite should share assets and permissions without forcing every use case into one editor.

## Design workspace

### First release

- Start from a blank page or a curated template.
- Choose a page format: A4 portrait/landscape, 16:9 presentation, square social post, story, or custom dimensions.
- Canvas with zoom and fit-to-page controls.
- Add text, images, rectangles, circles, lines and backgrounds.
- Select, drag, resize, rotate, duplicate, delete and reorder elements.
- Edit text content, font size, weight, alignment and color.
- Edit fill, border and opacity for shapes.
- Basic snap/alignment guides and multi-select.
- Multiple pages in one design.
- Save to a personal space or an explicitly selected Workspace.
- Export to PNG and PDF.

### Template categories

- Class presentation cover and section divider.
- Student club event flyer.
- Workshop / conference poster.
- Social media announcement and story.
- Project one-pager and infographic.
- CV / portfolio page.
- Study notes and revision sheet.

Templates should be editable starting points, not locked artwork. The first template pack should be small and genuinely useful; avoid a large low-quality template catalogue.

## Presentation workspace

Presentation remains a distinct linear editor:
- Slide list and ordering.
- Slide layouts and reusable themes.
- Text, images, shapes, charts and tables.
- Speaker notes and presenter view.
- Full-screen presentation.
- Export to PDF first; PPTX export is a later milestone and must be validated for layout fidelity.

## Shared asset and data model

- Reuse the existing authenticated file library and workspace permission checks.
- A design document owns an ordered list of pages; each page owns typed elements with stable IDs and normalized coordinates.
- Store element properties as validated structured JSON; never trust client-provided types, dimensions or external URLs.
- Keep document ownership separate from authorship and membership.
- Private documents remain private by default. Workspace sharing requires an explicit workspace association.
- Use revision numbers / optimistic concurrency for saves. A stale save must return a conflict and preserve the local draft.

## Interaction and accessibility

- All core actions should work with mouse, touch and keyboard.
- Provide visible focus, accessible labels, non-color-only selection states and undo/redo for common edits.
- Keep controls usable on narrow screens; on phones, prioritize simple edits and viewing over dense desktop toolbars.
- Autosave should show clear saving/saved/error states and never silently discard edits.

## Delivery sequence

1. Stabilize current whiteboard and slide persistence and verify permissions.
2. Add the design document/page data model and validation.
3. Build the canvas and element selection/manipulation layer.
4. Add text, shape, image and background editing.
5. Add multi-page documents and a small template starter pack.
6. Add reliable PNG/PDF export.
7. Add collaboration improvements, undo/redo and advanced design controls.

## Explicit non-goals for the first release

- Pixel-perfect Canva parity.
- Real-time multi-cursor editing and simultaneous object-level merging.
- Large stock photo/icon libraries.
- Advanced video editing, brand kits, complex animation or AI image generation.
- Guaranteed PowerPoint round-trip fidelity.

A useful first release should be fast, reliable and free to use for basic creation, rather than imitate every feature of a mature commercial design suite.
