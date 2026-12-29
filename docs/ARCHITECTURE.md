# NAMITRA — System Architecture

> **NAMITRA**: *Beyond Teaching — My Academic Universe*  
> A database-driven faculty portfolio and lifelong academic network for **Prof. Namita Tiwari** (Cryptography & Mathematics).

## 1. High-Level Stack
- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS v4 + React Router + KaTeX
- **Backend:** FastAPI (Python) + SQLAlchemy 2.0 (Async) + Alembic + JWT Auth
- **Database:** Neon Serverless PostgreSQL (`asyncpg` + TLS)
- **Email Service:** Brevo Transactional Email API v3 (invite-only onboarding & mentorship alerts)

## 2. Core Design Principles
1. **Zero Hardcoded Showcase Content:** Every public section (Faculty Profile, Batches, Courses, Classrooms, Lecture Series, Student Presentations, Alumni Directory, Research & Publications, Academic Initiatives, Testimonials, and Impact Metrics) is stored in Neon PostgreSQL and editable via the **Faculty Admin Dashboard**.
2. **Invite-Only Trust Model:** Students and Alumni join exclusively via Faculty Admin email invites (powered by Brevo API).
3. **Consent & Moderation First:** Student presentations, testimonials, and alumni/student public profiles require explicit `consent_public` and Faculty Admin `status = 'approved'` before appearing on public pages.
4. **Role-Based Access Control (RBAC):**
   - `admin` (Prof. Namita Tiwari): Full CMS, invite management, moderation queue, analytics.
   - `student`: Profile, presentation uploads, forum participation, mentorship requests, feedback.
   - `alumni`: *"Where Are They Now?"* career profile, mentor availability toggle, mentorship responses, success stories.
   - `public`: Read-only access to approved, consented content.

## 3. Repository Structure
```text
NAMITRA/
├── docs/                  # Architecture, DB Schema, API Reference
├── backend/
│   ├── alembic/           # Database migrations
│   ├── app/
│   │   ├── config.py      # Environment & settings
│   │   ├── database.py    # Neon async engine & session
│   │   ├── models/        # SQLAlchemy ORM models
│   │   ├── schemas/       # Pydantic request/response schemas
│   │   ├── routers/       # FastAPI route modules (public, auth, admin, community)
│   │   └── services/      # Auth, Brevo email, storage helpers
│   └── requirements.txt
└── frontend/
    └── src/
        ├── api/           # Typed API client
        ├── components/    # Navbar, Footer, MathFormula, UI primitives
        ├── context/       # AuthContext (JWT session)
        └── pages/         # Public pages, Community hubs, Faculty Admin Dashboard
```
