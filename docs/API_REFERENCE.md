# NAMITRA — API Reference

Base URL (dev): `http://localhost:8000`  
Interactive OpenAPI docs: `http://localhost:8000/docs`

## Health
- `GET /api/health` — Returns service status, Neon DB config status, Brevo config status, and Cloudinary config status.

## Cloudinary Signed Uploads (`/api/uploads`)
- `POST /api/uploads/sign` — Generates a short-lived SHA-1 Cloudinary upload signature for authenticated users (`portraits`, `notes`, `initiatives` restricted to `admin`; `presentations` open to `student`, `alumni`, `admin`).

## Authentication (`/api/auth`)
- `POST /api/auth/login` — Email & password login returning JWT `access_token` and `user`.
- `GET /api/auth/me` — Returns current authenticated user profile.
- `GET /api/auth/invites/{token}` — Validates an invite token before registration.
- `POST /api/auth/accept-invite` — Registers a Student or Alumni account from an invite token.

## Public Showcase (`/api/public`)
- `GET /api/public/overview` — Single payload for Homepage (Profile, Impact Metrics, Batches, Presentations, Lectures, Alumni, Testimonials, Initiatives).
- `GET /api/public/profile` — Faculty Profile.
- `GET /api/public/batches` — Teaching Legacy Batch Timeline.
- `GET /api/public/courses` — Courses & Classroom Resources.
- `GET /api/public/lectures` — Faculty & Student Lecture Series (`?series_type=...`).
- `GET /api/public/publications` — Research & Publications (`?pub_type=...`).
- `GET /api/public/initiatives` — Academic Initiatives.
- `GET /api/public/presentations` — Approved & consented Student Presentations.
- `GET /api/public/alumni` — Approved & consented Alumni Directory (*Where Are They Now?*).
- `GET /api/public/testimonials` — Approved & consented Testimonials.
- `GET /api/public/archive?q=...` — Living Academic Archive search.

## Faculty Admin (`/api/admin` — requires `role=admin`)
- `PUT /api/admin/profile` — Update Prof. Namita Tiwari's Faculty Profile.
- `POST /api/admin/impact`, `PUT /api/admin/impact/{id}`, `DELETE /api/admin/impact/{id}` — Manage Impact Metrics.
- `POST /api/admin/batches`, `PUT /api/admin/batches/{id}`, `DELETE /api/admin/batches/{id}` — Manage Batches.
- `POST /api/admin/courses`, `DELETE /api/admin/courses/{id}`, `POST /api/admin/classroom-resources` — Manage Courses & Classrooms.
- `POST /api/admin/lectures`, `DELETE /api/admin/lectures/{id}` — Manage Lecture Series.
- `POST /api/admin/publications`, `DELETE /api/admin/publications/{id}` — Manage Research & Publications.
- `POST /api/admin/initiatives`, `DELETE /api/admin/initiatives/{id}` — Manage Academic Initiatives.
- `GET /api/admin/moderation` — View pending Presentations, Testimonials, and Alumni profiles.
- `PATCH /api/admin/presentations/{id}`, `PATCH /api/admin/testimonials/{id}`, `PATCH /api/admin/alumni/{id}` — Approve/reject/feature submissions.
- `GET /api/admin/invites`, `POST /api/admin/invites` — Issue Student/Alumni invites & send transactional email via Brevo API.
- `GET /api/admin/users`, `PATCH /api/admin/users/{id}/promote-alumni`, `POST /api/admin/batches/{id}/promote-alumni` — View members and promote Students or entire Batches to Alumni.

## Community (`/api/community` — requires authenticated Student/Alumni/Admin)
- `POST /api/community/presentations` — Submit student presentation (moderation queue).
- `POST /api/community/testimonials` — Submit feedback with `consent_public` (moderation queue).
- `PUT /api/community/alumni/me` — Update Alumni *"Where Are They Now?"* profile.
- `GET /api/community/forum`, `POST /api/community/forum`, `POST /api/community/forum/{id}/replies` — Student Connect threads.
- `GET /api/community/mentorship`, `POST /api/community/mentorship`, `PATCH /api/community/mentorship/{id}` — Mentorship requests + Brevo alerts.
