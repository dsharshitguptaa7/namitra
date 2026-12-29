from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_, select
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
        'batches': [BatchOut.model_validate(b) for b in batches],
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
    return [BatchOut.model_validate(r) for r in rows]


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
