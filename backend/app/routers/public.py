from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.database import get_db
from app.models import (
    AlumniProfile,
    Batch,
    Course,
    FacultyProfile,
    ImpactMetric,
    Initiative,
    LectureSeries,
    Presentation,
    Publication,
    Testimonial,
    User,
)
from app.schemas import (
    AlumniOut,
    BatchOut,
    CourseOut,
    FacultyProfileOut,
    ImpactMetricOut,
    InitiativeOut,
    LectureOut,
    PresentationOut,
    PublicationOut,
    TestimonialOut,
)
from app.services.cache import get_cached, set_cached

router = APIRouter(prefix='/api/public', tags=['Public Showcase'])


async def _serialize_batches_with_live_counts(db: AsyncSession, batches: list[Batch]) -> list[BatchOut]:
    """Attach live registered student counts per batch so Batches UI stays accurate."""
    counts_rows = (
        await db.execute(
            select(User.batch_id, func.count(User.id))
            .where(User.batch_id.is_not(None), User.role == 'student')
            .group_by(User.batch_id)
        )
    ).all()
    live_counts = {bid: int(cnt) for bid, cnt in counts_rows}
    out: list[BatchOut] = []
    for b in batches:
        item = BatchOut.model_validate(b)
        item.students_count = max(item.students_count or 0, live_counts.get(b.id, 0))
        out.append(item)
    return out


@router.get('/overview')
async def get_homepage_overview(db: AsyncSession = Depends(get_db)):
    cached = get_cached('overview')
    if cached is not None:
        return cached

    profile = await db.scalar(select(FacultyProfile))
    metrics = (await db.scalars(select(ImpactMetric).order_by(ImpactMetric.sort_order))).all()
    batches = (await db.scalars(select(Batch).order_by(Batch.start_year))).all()
    presentations = (
        await db.scalars(
            select(Presentation)
            .where(Presentation.status == 'approved', Presentation.consent_public.is_(True))
            .order_by(Presentation.is_best_pick.desc(), Presentation.created_at.desc())
            .limit(4)
        )
    ).all()
    lectures = (await db.scalars(select(LectureSeries).order_by(LectureSeries.id).limit(4))).all()
    alumni = (
        await db.scalars(
            select(AlumniProfile)
            .where(AlumniProfile.status == 'approved', AlumniProfile.consent_public.is_(True))
            .order_by(AlumniProfile.id)
            .limit(3)
        )
    ).all()
    testimonials = (
        await db.scalars(
            select(Testimonial)
            .where(Testimonial.status == 'approved', Testimonial.consent_public.is_(True))
            .order_by(Testimonial.id)
            .limit(3)
        )
    ).all()
    initiatives = (await db.scalars(select(Initiative).order_by(Initiative.id).limit(3))).all()

    return set_cached('overview', {
        'profile': FacultyProfileOut.model_validate(profile) if profile else None,
        'impact_metrics': [ImpactMetricOut.model_validate(m) for m in metrics],
        'batches': await _serialize_batches_with_live_counts(db, batches),
        'presentations': [PresentationOut.model_validate(p) for p in presentations],
        'lectures': [LectureOut.model_validate(l) for l in lectures],
        'alumni': [AlumniOut.model_validate(a) for a in alumni],
        'testimonials': [TestimonialOut.model_validate(t) for t in testimonials],
        'initiatives': [InitiativeOut.model_validate(i) for i in initiatives],
    })


@router.get('/profile', response_model=FacultyProfileOut | None)
async def get_faculty_profile(db: AsyncSession = Depends(get_db)):
    profile = await db.scalar(select(FacultyProfile))
    return FacultyProfileOut.model_validate(profile) if profile else None


@router.get('/batches', response_model=list[BatchOut])
async def list_batches(db: AsyncSession = Depends(get_db)):
    rows = (await db.scalars(select(Batch).order_by(Batch.start_year))).all()
    return await _serialize_batches_with_live_counts(db, rows)


@router.get('/courses', response_model=list[CourseOut])
async def list_courses(db: AsyncSession = Depends(get_db)):
    rows = (
        await db.scalars(select(Course).options(selectinload(Course.resources)).order_by(Course.id))
    ).all()
    return [CourseOut.model_validate(r) for r in rows]


@router.get('/lectures', response_model=list[LectureOut])
async def list_lectures(series_type: str | None = None, db: AsyncSession = Depends(get_db)):
    stmt = select(LectureSeries).order_by(LectureSeries.id)
    if series_type:
        stmt = stmt.where(LectureSeries.series_type == series_type)
    rows = (await db.scalars(stmt)).all()
    return [LectureOut.model_validate(r) for r in rows]


@router.get('/publications', response_model=list[PublicationOut])
async def list_publications(pub_type: str | None = None, db: AsyncSession = Depends(get_db)):
    stmt = select(Publication).order_by(Publication.year.desc(), Publication.id.desc())
    if pub_type and pub_type != 'All':
        stmt = stmt.where(Publication.pub_type == pub_type)
    rows = (await db.scalars(stmt)).all()
    return [PublicationOut.model_validate(r) for r in rows]


@router.get('/initiatives', response_model=list[InitiativeOut])
async def list_initiatives(db: AsyncSession = Depends(get_db)):
    rows = (await db.scalars(select(Initiative).order_by(Initiative.id.desc()))).all()
    return [InitiativeOut.model_validate(r) for r in rows]


@router.get('/presentations', response_model=list[PresentationOut])
async def list_presentations(
    subject: str | None = None,
    batch: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Presentation).where(Presentation.status == 'approved', Presentation.consent_public.is_(True))
    if subject:
        stmt = stmt.where(Presentation.subject == subject)
    if batch:
        stmt = stmt.where(Presentation.batch_label == batch)
    rows = (await db.scalars(stmt.order_by(Presentation.is_best_pick.desc(), Presentation.id.desc()))).all()
    return [PresentationOut.model_validate(r) for r in rows]


@router.get('/alumni', response_model=list[AlumniOut])
async def list_alumni(batch: str | None = None, industry: str | None = None, db: AsyncSession = Depends(get_db)):
    stmt = select(AlumniProfile).where(AlumniProfile.status == 'approved', AlumniProfile.consent_public.is_(True))
    if batch:
        stmt = stmt.where(AlumniProfile.batch_label == batch)
    if industry:
        stmt = stmt.where(AlumniProfile.industry == industry)
    rows = (await db.scalars(stmt.order_by(AlumniProfile.id))).all()
    return [AlumniOut.model_validate(r) for r in rows]


@router.get('/testimonials', response_model=list[TestimonialOut])
async def list_testimonials(db: AsyncSession = Depends(get_db)):
    rows = (
        await db.scalars(
            select(Testimonial)
            .where(Testimonial.status == 'approved', Testimonial.consent_public.is_(True))
            .order_by(Testimonial.id.desc())
        )
    ).all()
    return [TestimonialOut.model_validate(r) for r in rows]


@router.get('/archive')
async def search_living_archive(q: str = Query('', max_length=120), db: AsyncSession = Depends(get_db)):
    term = f'%{q.strip()}%'
    courses = (
        await db.scalars(
            select(Course)
            .options(selectinload(Course.resources))
            .where(or_(Course.title.ilike(term), Course.description.ilike(term)))
        )
    ).all()
    lectures = (
        await db.scalars(
            select(LectureSeries).where(or_(LectureSeries.title.ilike(term), LectureSeries.summary.ilike(term)))
        )
    ).all()
    presentations = (
        await db.scalars(
            select(Presentation).where(
                Presentation.status == 'approved',
                Presentation.consent_public.is_(True),
                or_(Presentation.title.ilike(term), Presentation.abstract.ilike(term), Presentation.subject.ilike(term)),
            )
        )
    ).all()
    publications = (
        await db.scalars(
            select(Publication).where(or_(Publication.title.ilike(term), Publication.abstract.ilike(term)))
        )
    ).all()
    initiatives = (
        await db.scalars(
            select(Initiative).where(or_(Initiative.title.ilike(term), Initiative.description.ilike(term)))
        )
    ).all()

    return {
        'query': q,
        'courses': [CourseOut.model_validate(c) for c in courses],
        'lectures': [LectureOut.model_validate(l) for l in lectures],
        'presentations': [PresentationOut.model_validate(p) for p in presentations],
        'publications': [PublicationOut.model_validate(p) for p in publications],
        'initiatives': [InitiativeOut.model_validate(i) for i in initiatives],
    }


class ChatQueryIn(BaseModel):
    message: str


@router.post('/chat')
async def chat_with_namitra(payload: ChatQueryIn, db: AsyncSession = Depends(get_db)):
    q = payload.message.strip().lower()
    if not q:
        return {
            'reply': 'Ask me anything about Prof. Namita Tiwari, her cryptography research, CV, courses, batches, alumni mentors, or how to use NAMITRA!',
            'links': [{'label': 'Faculty Profile', 'to': '/about'}],
        }

    profile = await db.scalar(select(FacultyProfile))
    cv = (profile.cv_data if profile and profile.cv_data else {}) or {}

    # 1. Ph.D. Supervision
    if any(k in q for k in ('phd', 'ph.d', 'scholar', 'doctoral', 'supervis')):
        scholars = cv.get('phd_scholars', [])
        names = ', '.join(f"{s['name']} ({s['status']})" for s in scholars)
        return {
            'reply': f"Prof. Namita Tiwari supervises {len(scholars)} Ph.D. scholars at CSJM University, Kanpur (2 awarded in 2026, 4 ongoing): {names}.",
            'links': [{'label': 'View Ph.D. Scholars', 'to': '/about'}],
        }

    # 2. Patents & Funded Projects
    if any(k in q for k in ('patent', 'project', 'dst', 'c3ihub', 'funding', 'grant')):
        projects = cv.get('research_projects', [])
        patents = cv.get('patents', [])
        proj_str = '; '.join(f"{p['title']} ({p['agency']}, {p['amount']})" for p in projects)
        return {
            'reply': f"Prof. Tiwari holds {len(patents)} Indian patent applications (14 published, 3 under filing) and serves as Principal Investigator on {len(projects)} funded projects (₹10.5 L total): {proj_str}.",
            'links': [{'label': 'Explore Patents & Projects', 'to': '/research'}],
        }

    # 3. Research & Publications
    if any(k in q for k in ('research', 'paper', 'publication', 'journal', 'book', 'conference', 'post-quantum', 'ntru', 'ecdlp', 'signature', 'lattice')):
        pubs = (await db.scalars(select(Publication).order_by(Publication.year.desc()))).all()
        matched = [
            p for p in pubs
            if any(w in (p.title + ' ' + p.abstract + ' ' + p.venue).lower() for w in q.split() if len(w) > 3)
        ]
        sample = matched[:3] if matched else pubs[:3]
        titles = ' | '.join(f"“{p.title}” ({p.year})" for p in sample)
        return {
            'reply': f"Prof. Namita Tiwari has 66 total publications (21 SCI/Scopus journals, 33 international conferences, 9 book chapters, 3 books). Key highlights: {titles}.",
            'links': [{'label': 'Browse Publications', 'to': '/research'}],
        }

    # 4. Courses, Notes & Assignments
    if any(k in q for k in ('course', 'class', 'note', 'assignment', 'syllabus', 'submit', 'batch')):
        batches = (await db.scalars(select(Batch).order_by(Batch.start_year.desc()))).all()
        courses = (await db.scalars(select(Course).order_by(Course.id))).all()
        b_list = ', '.join(f"{b.label} ({b.program})" for b in batches[:4])
        c_list = ', '.join(f"{c.code}: {c.title}" for c in courses[:4])
        return {
            'reply': (
                f"Currently {len(batches)} batches ({b_list}) and {len(courses)} courses ({c_list}) are active. "
                "Students enrolled by Prof. Tiwari can view course notes, pinned announcements, due dates, and submit assignment PDFs inside Portal → Classrooms & Notes."
            ),
            'links': [
                {'label': 'Courses Designed', 'to': '/courses'},
                {'label': 'Open Student Portal', 'to': '/portal'},
            ],
        }

    # 5. Alumni & Mentorship
    if any(k in q for k in ('alumni', 'mentor', 'feed', 'internship', 'career', 'session')):
        alumni = (
            await db.scalars(
                select(AlumniProfile).where(AlumniProfile.status == 'approved', AlumniProfile.consent_public.is_(True))
            )
        ).all()
        names = ', '.join(f"{a.name} ({a.organization})" for a in alumni[:3])
        return {
            'reply': (
                f"NAMITRA connects {len(alumni)}+ verified alumni mentors (including {names}). "
                "Students can browse the Alumni Feed (Mini-LinkedIn) for internships & Ph.D. openings, or book 1:1 mentorship sessions inside the Student Workspace."
            ),
            'links': [
                {'label': 'Alumni Directory', 'to': '/alumni'},
                {'label': 'Mentorship Connect', 'to': '/mentorship'},
            ],
        }

    # 6. Portal, Login, Invite, Reset Password
    if any(k in q for k in ('login', 'sign in', 'portal', 'invite', 'password', 'reset', 'join', 'register')):
        return {
            'reply': (
                "NAMITRA is an invite-only academic community. Click 'Student / Alumni Portal' in the top bar to sign in, accept your email invite link, or use 'Forgot password?' to receive a 30-minute reset link."
            ),
            'links': [{'label': 'Go to Portal', 'to': '/portal'}],
        }

    # 7. Cryptography Lab
    if any(k in q for k in ('crypto', 'cipher', 'rsa', 'diffie', 'hellman', 'hash', 'avalanche', 'lab')):
        return {
            'reply': (
                "On the Home page, try the Interactive Cryptography Lab featuring 4 live tools: Modular Shift Cipher, Diffie–Hellman Key Exchange, RSA Digital Signature (with tamper simulation), and Hash Avalanche Diffusion!"
            ),
            'links': [{'label': 'Open Home & Crypto Lab', 'to': '/'}],
        }

    # 8. Profile / CV / Contact / Default
    if profile:
        ids = profile.academic_ids or {}
        return {
            'reply': (
                f"{profile.name} is {profile.title} at {profile.institution or 'CSJM University, Kanpur'}, with {profile.years_experience} of teaching & research experience. "
                f"Contact: {profile.email or 'namitatiwari@csjmu.ac.in'} | ORCID: {ids.get('orcid', '0000-0002-9039-5696')}."
            ),
            'links': [
                {'label': 'Full Faculty Profile & CV', 'to': '/about'},
                {'label': 'Research & Patents', 'to': '/research'},
            ],
        }

    return {
        'reply': 'Welcome to NAMITRA! Ask me about Prof. Namita Tiwari’s CV, publications, patents, Ph.D. scholars, courses, alumni mentors, or portal access.',
        'links': [{'label': 'Explore Faculty Profile', 'to': '/about'}],
    }
