# CampusFlow prototype status

Last updated: 19 December 2026

## Available in the prototype

- **School Life:** course manager, academic planner, assignments, exams, reading and study sessions with due dates, priorities, status tracking, a seven-day summary and a monthly calendar view.

- **Student Journey:** private student profiles, opportunity search, explainable profile matching, saved opportunities, application tracking, editable CV and statement drafts, and PDF/DOCX exports.
- **Opportunity detail pages:** each listing opens a page with eligibility, location, dates, duration, funding/pay details, official links and a verification label.
- **Opportunity discovery filters:** category, keyword, country, city, subject, programme year, duration, funding, scholarship basis, delivery format and compensation/expense arrangement. Country and city fields accept free text and suggest locations already present in the catalogue.
- **Curated catalogue:** 38 records across university programmes, scholarships, internships, summer programmes, competitions and volunteering. Records are based on official public sources. The catalogue is growing, not exhaustive, and is not automatically crawled from every country or institution.
- **Staff curation:** staff-only create/edit/archive controls. Published records need an official source and verification. Material edits automatically unpublish a record until staff explicitly re-check the source.
- **Team projects:** shared projects, access roles, task owners, status/progress, due dates, and dashboard reminders for overdue or next-seven-day deadlines. Reminders are in-app; there is no email/push reminder service yet.
- **Design Studio:** selectable templates and formats with a live preview, editable designs, direct image upload and images from Files.
- **AI Provider Centre:** OpenAI, Anthropic, Gemini, Mistral, Groq, OpenRouter, DeepSeek and custom OpenAI-compatible HTTPS endpoints. Keys are encrypted at rest. Users must select a model ID, test the connection and explicitly consent before each prompt is sent. Usage counts and character totals are displayed without storing prompt/response text.

## Important boundaries

- A public-source verification label means CampusFlow checked an official public page. It is not university approval, endorsement or a partnership.
- Institution-confirmed and partnership-confirmed labels require direct evidence recorded internally. No university partnership is claimed by the current prototype.
- A match score measures profile relevance against published criteria. It is not an admission probability, scholarship probability or guarantee.
- Students provide their own personal answers, verify facts, make decisions and submit through the institution's official portal. CampusFlow does not submit applications or impersonate students.
- AI prompts are sent only after the student initiates a request and confirms consent. Only the text entered in the prompt is sent; profiles, files and project records are not attached automatically.
- AI usage figures are not dollar estimates. API billing is controlled by the provider; CampusFlow does not currently enforce a dollar spending cap.
- Custom AI endpoints must be public HTTPS on port 443 and are checked against private-network addresses; redirects are blocked.
- Team reminders are in-app only. Shared whiteboards use periodic refresh, not true real-time co-editing.

## Still needed before a broad public launch

- Grow and continuously maintain the catalogue through official feeds, documented partnerships and a staff verification workflow; do not promise complete worldwide coverage.
- Establish formal university/provider partnerships where direct confirmation, data exchange or co-branded services are desired.
- Complete privacy/legal review for student data, international data transfers, AI provider terms, retention and minors.
- Add dollar-level AI usage budgets and stronger operational monitoring before enabling broad AI usage.
- Add email/push notifications, more export formats and richer portfolio features.
- Complete end-to-end testing with representative student and staff accounts and review accessibility, mobile layouts and security.
