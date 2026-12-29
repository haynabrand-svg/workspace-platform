# Campus Flow — visual direction and UI system

## Product feeling
Campus Flow should feel like a calm, personal student workspace: welcoming, focused, editorial, and practical. The interface should be visually rich enough to feel cared for, but never crowded or childish. It should work for students, independent learners, and small communities.

## Reference principles
Use these as visual principles rather than copying another product:
- Editorial dashboards: clear page titles, generous whitespace, concise supporting text, and strong typographic hierarchy.
- Calm productivity tools: predictable navigation, consistent card geometry, restrained borders, and clear active states.
- Modern learning spaces: warm neutral surfaces, subtle botanical colors, and approachable visual cues.
- Creative studios: allow more expressive color and canvas space in creation tools while preserving the same navigation language.

## Color and surfaces
- Base canvas: warm off-white (#fbfcf9).
- Main surface: white (#ffffff).
- Primary accent: muted sage green (#7c8c70), with darker accessible text treatment.
- Secondary accents: soft lavender and muted blue for optional categories and module differentiation.
- Use gradients only as quiet background atmosphere, not behind dense text.
- Maintain visible borders and focus indicators; never rely on color alone for status.

## Typography and layout
- Use a restrained sans-serif stack already available in the app; no external font dependency.
- Page title: large, compact letter spacing, short line length.
- Eyebrow labels: small uppercase text with tracking, used sparingly.
- Body copy: comfortable line height and muted color with sufficient contrast.
- Standard content width should be readable on desktop and fluid on mobile.
- Cards should have consistent radii, spacing, and hover behavior.

## Navigation and interaction
- Keep the left navigation grouped by task and account area.
- Make the active page obvious.
- Keep search and account actions in the top bar.
- Use consistent button hierarchy: one clear primary action per panel, secondary actions visually quieter.
- Ensure keyboard focus, labels, error feedback, and mobile layouts are usable.

## Imagery and background treatment
- Prefer abstract, CSS-generated visual motifs and lightweight illustrations over stock-photo backgrounds.
- Avoid decorative images behind text or controls.
- Use original, non-branded visual motifs (soft rings, rounded geometric shapes, gentle gradients) so the app remains fast and does not require paid assets.
- If real illustrations are introduced later, use a consistent line/shape language and provide alt text.

## Localization
- French, English, and Spanish are the first supported interface locales.
- The automatic option selects among currently available locales based on browser language.
- Keep translation keys and labels centralized where practical; never translate user-created content such as note titles, project names, or file names.
- Dates and numbers should use the active locale.
- Any newly added UI must include all supported translations before being considered complete.

## Accessibility and responsive behavior
- Preserve semantic headings and landmarks.
- Inputs need visible labels and focus states.
- Do not encode meaning with flags alone; always show language names.
- On small screens, cards should stack, side navigation should remain usable, and controls should not overflow.
- Respect reduced motion where transitions are added.

## Current implementation notes
The dashboard and main workspace shell have received a visual refinement pass using CSS-only gradients, abstract rings, card consistency, and responsive adjustments. Main navigation and selected primary workspace headings now have French, English, and Spanish strings. This is an incremental rollout: not every module form, notification, or empty state is localized yet, and should not be represented as fully translated until each module is reviewed.
