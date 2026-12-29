# Student Journey API

Authenticated endpoints under /api/v1/journey/:
- GET/PUT/PATCH profile/: private student profile.
- GET opportunities/ and opportunities/matches/: published opportunities and transparent rules-based match explanations.
- GET/POST/DELETE saved-opportunities/: private saved list.
- GET/POST/PATCH/DELETE applications/: private application tracker.
- GET/POST/PATCH/DELETE documents/: CV, personal statement and essay drafts.
- POST documents/generate_template/: create an editable, profile-informed starter draft.

Opportunity publishing is staff-only through Django admin. Each listing must include an official provider URL. Add source and eligibility facts from the provider; set verified_at only after checking the official source. The match score is a relevance aid, not an admissions prediction or eligibility guarantee. No external opportunity feed or AI writing API is claimed by this first backend slice.
