# CampusFlow

**Your personal student workspace, from school life to future opportunities.**

CampusFlow brings student life, university applications, scholarships, internships, competitions, volunteering and collaborative projects into one connected platform.

## Product spaces

1. **School Life** — private courses, assignments, exams, reading and study-session planning.
2. **Student Journey** — student profile, opportunity discovery, eligibility guidance, application tracking and editable CV/statement drafts.
3. **Opportunity Radar** — curated university programmes, scholarships, internships, summer programmes, competitions and volunteering opportunities.
4. **Team Workspace** — shared workspaces, member roles, project boards, task ownership, progress and deadline reminders.
5. **Personal Portfolio & Projects** — record skills, experiences, achievements and personal projects; a fuller portfolio builder is planned.

## Current prototype

- Next.js and TypeScript frontend with a Django REST API.
- Private user profiles, files, projects and application records.
- Opportunity search by category, country, city, subject, programme year, duration, funding, scholarship basis, delivery format and pay/expense arrangement.
- School Life course and academic-item planner with private records, due dates, statuses, weekly summary and a monthly calendar view.
- Dedicated opportunity detail pages with eligibility, dates, costs and official source links.
- Staff-only opportunity curation with source verification, publication controls and automatic re-verification after material edits.
- Design Studio templates, page-format preview, image upload and Files-library image selection.
- CV and statement drafts with PDF and DOCX export.
- Optional AI Provider Centre supporting OpenAI, Anthropic, Gemini, Mistral, Groq, OpenRouter, DeepSeek and custom OpenAI-compatible HTTPS endpoints.

The opportunity catalogue currently contains 38 curated public-source records. It is intentionally not described as exhaustive or automatically collected from every institution or country. Public-source checks are not university endorsements or partnerships.

## Student agency and institutional integrity

CampusFlow helps students discover opportunities, understand published criteria, organise documents and prepare drafts. Students provide their own personal answers, verify all facts, make decisions and submit directly through official institutional channels. CampusFlow does not guarantee admission or submit applications on a student's behalf.

A public-source verification label means a staff member checked a public official page. Institution-confirmed and partnership-confirmed labels require direct evidence. No university partnership is claimed unless a documented agreement exists.

## AI and privacy

AI use is optional. Students connect their own provider API keys; keys are encrypted at rest. Every prompt requires an explicit user action and consent. Only the text entered in the prompt is sent—CampusFlow does not attach the student's profile, files or project records automatically. Usage summaries show request and character counts, not dollar costs; provider billing remains separate.

## Important prototype limitations

- The opportunity catalogue is curated and growing, not exhaustive; there is no automatic global crawler.
- Institutional data integrations and formal university partnerships are not yet established.
- AI provider dollar spending caps are not implemented; students must monitor provider billing.
- Project deadline alerts are in-app; email/push reminders are not yet implemented.
- Shared whiteboards use periodic refresh rather than true real-time co-editing.
- A full school timetable/LMS and richer portfolio builder remain on the roadmap.

## Repository structure

- `frontend/` — Next.js and TypeScript application.
- `backend/` — Django API and database models.
- `docs/` — product, architecture, security, AI and curation documentation.

## Documentation

- [Prototype status and launch boundaries](docs/PRODUCT_STATUS.md)
- [Opportunity curation and verification policy](docs/OPPORTUNITY_CURATION_POLICY.md)
- [AI provider setup and privacy](docs/AI_PROVIDER_INTEGRATION.md)
- [Project overview](docs/PROJECT_OVERVIEW.md)
- [System architecture](docs/ARCHITECTURE.md)
- [Security and data governance](docs/SECURITY_AND_DATA_GOVERNANCE.md)
- [Roadmap](docs/ROADMAP.md)
- [Development guide](docs/DEVELOPMENT_GUIDE.md)
- [Technical prototype setup](docs/TECHNICAL_PROTOTYPE.md)
- [Contributing](CONTRIBUTING.md)

## Development checks

From `frontend/`:

```bash
npm install
npm run lint
npm run typecheck
npm run build
```

From `backend/`:

```bash
pip install -r requirements.txt
python manage.py check
python manage.py test
```

All work for the current prototype is maintained on `prototype/foundation`. Do not merge into `main` without an explicit release decision.
