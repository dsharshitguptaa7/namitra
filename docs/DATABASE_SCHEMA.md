# NAMITRA — Database Schema (Neon PostgreSQL)

All public showcase content, user accounts, invites, and community interactions are stored in Neon PostgreSQL.

## Entity Groups

### 1. Identity, Faculty Profile & Batches (`core.py`)
- **`faculty_profile`**: Stores Prof. Namita Tiwari's editable profile (name, title, tagline, Hindi motto, short bio, philosophy, qualifications, research interests, achievements, portrait URL).
- **`impact_metrics`**: Dynamic/editable impact counters shown on the Homepage and Impact Dashboard.
- **`batches`**: Teaching cohorts (e.g., `2018-19`, `2024-25`), program, student count, highlights, top presentation, and alumni sample.
- **`users`**: Authenticated accounts (`admin`, `student`, `alumni`) with batch link, bio, interests, and `consent_public`.
- **`invites`**: Invite-only onboarding tokens issued by Faculty Admin and emailed via Brevo.
- **`alumni_profiles`**: *"Where Are They Now?"* career records (designation, organization, industry, higher education, story, `available_for_mentorship`, `consent_public`, `status`).

### 2. Academic Content (`academic.py`)
- **`courses`**: Courses designed & offered (code, title, level, objectives, outcomes, syllabus modules).
- **`classroom_resources`**: Subject-wise lecture notes, recorded lectures (YouTube/Vimeo), classroom activities, and assignments (with KaTeX formula support).
- **`lecture_series`**: Dual-series sessions (`Faculty Lecture Series` and `Student Lecture Series`) with speaker, date, status (`Upcoming` / `Recorded`), video & slides.
- **`publications`**: Journal papers, book chapters, conferences, funded projects, and research scholars.
- **`initiatives`**: Workshops, seminars, collaborations, and student development initiatives with outcomes.

### 3. Community & Moderation (`community.py`)
- **`presentations`**: Student Knowledge Hub submissions (PPTs, projects, research) with `is_best_pick`, `consent_public`, and `status` (`pending` / `approved` / `rejected`).
- **`testimonials`**: Written & video student/alumni feedback with `consent_public` and moderation `status`.
- **`forum_threads`** & **`forum_replies`**: Student Connect batch communities and senior-junior Q&A.
- **`mentorship_requests`**: Structured student-to-alumni/faculty mentorship workflow (`pending` → `accepted` / `declined`).
