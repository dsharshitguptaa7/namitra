from datetime import datetime, timedelta, timezone
import secrets
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.config import get_settings
from app.database import get_db
from app.models import (
    AlumniProfile,
    Batch,
    ClassroomResource,
    Course,
    CourseEnrollment,
    FacultyProfile,
    ImpactMetric,
    Initiative,
    Invite,
    LectureSeries,
    Presentation,
    Publication,
    Testimonial,
    User,
)
from app.schemas import (
    AlumniOut,
    BatchIn,
    BatchOut,
    ClassroomResourceIn,
    ClassroomResourceOut,
    CourseIn,
    CourseOut,
    FacultyProfileOut,
    FacultyProfileUpdate,
    ImpactMetricIn,
    ImpactMetricOut,
    InitiativeIn,
    InitiativeOut,
    InviteCreate,
    InviteOut,
    LectureIn,
    LectureOut,
    ModerationDecision,
    PresentationModerate,
    PresentationOut,
    PublicationIn,
    PublicationOut,
    TestimonialOut,
    UserOut,
)
from app.services.auth import require_admin
from app.services.cache import invalidate_public_cache
from app.services.email import send_transactional_email

router = APIRouter(prefix='/api/admin', tags=['Faculty Admin'])


@router.put('/profile', response_model=FacultyProfileOut)
async def update_faculty_profile(
    payload: FacultyProfileUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    profile = await db.scalar(select(FacultyProfile))
    if not profile:
        profile = FacultyProfile(
            name=payload.name or 'Prof. Namita Tiwari',
            title=payload.title or 'Professor of Cryptography & Mathematics',
            tagline=payload.tagline or 'Beyond the Classroom, Building Connections for Life.',
        )
        db.add(profile)

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(profile, field, value)

    await db.commit()
    await db.refresh(profile)
    invalidate_public_cache()
    return FacultyProfileOut.model_validate(profile)


# --- Impact Metrics ---
@router.post('/impact', response_model=ImpactMetricOut)
async def create_impact_metric(
    payload: ImpactMetricIn,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    row = ImpactMetric(**payload.model_dump())
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return ImpactMetricOut.model_validate(row)


@router.put('/impact/{metric_id}', response_model=ImpactMetricOut)
async def update_impact_metric(
    metric_id: int,
    payload: ImpactMetricIn,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    row = await db.get(ImpactMetric, metric_id)
    if not row:
        raise HTTPException(status_code=404, detail='Impact metric not found')
    for field, value in payload.model_dump().items():
        setattr(row, field, value)
    await db.commit()
    await db.refresh(row)
    return ImpactMetricOut.model_validate(row)


@router.delete('/impact/{metric_id}')
async def delete_impact_metric(metric_id: int, db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    row = await db.get(ImpactMetric, metric_id)
    if not row:
        raise HTTPException(status_code=404, detail='Impact metric not found')
    await db.delete(row)
    await db.commit()
    return {'deleted': True}


# --- Batches ---
@router.post('/batches', response_model=BatchOut)
async def create_batch(payload: BatchIn, db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    existing = await db.execute(select(Batch).where(Batch.slug == payload.slug))
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=409,
            detail=f"A batch with slug '{payload.slug}' already exists. Please use a different label or year.",
        )
    row = Batch(**payload.model_dump())
    db.add(row)
    await db.commit()
    await db.refresh(row)
    invalidate_public_cache()
    return BatchOut.model_validate(row)


@router.put('/batches/{batch_id}', response_model=BatchOut)
async def update_batch(
    batch_id: int, payload: BatchIn, db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)
):
    row = await db.get(Batch, batch_id)
    if not row:
        raise HTTPException(status_code=404, detail='Batch not found')
    for field, value in payload.model_dump().items():
        setattr(row, field, value)
    await db.commit()
    await db.refresh(row)
    invalidate_public_cache()
    return BatchOut.model_validate(row)


@router.delete('/batches/{batch_id}')
async def delete_batch(batch_id: int, db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    row = await db.get(Batch, batch_id)
    if not row:
        raise HTTPException(status_code=404, detail='Batch not found')
    await db.delete(row)
    await db.commit()
    invalidate_public_cache()
    return {'deleted': True}


# --- Courses & Classroom Resources ---
@router.post('/courses', response_model=CourseOut)
async def create_course(payload: CourseIn, db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    existing = await db.scalar(
        select(Course).where(Course.batch_id == payload.batch_id, Course.code == payload.code)
    )
    if existing:
        raise HTTPException(
            status_code=409,
            detail=f"Course '{payload.code}' already exists in this batch.",
        )
    row = Course(**payload.model_dump())
    db.add(row)
    await db.commit()
    result = await db.scalars(
        select(Course).where(Course.id == row.id).options(selectinload(Course.resources))
    )
    invalidate_public_cache()
    return CourseOut.model_validate(result.one())


@router.delete('/courses/{course_id}')
async def delete_course(course_id: int, db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    row = await db.get(Course, course_id)
    if not row:
        raise HTTPException(status_code=404, detail='Course not found')
    await db.delete(row)
    await db.commit()
    return {'deleted': True}


@router.post('/classroom-resources', response_model=ClassroomResourceOut)
async def create_classroom_resource(
    payload: ClassroomResourceIn, db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)
):
    row = ClassroomResource(**payload.model_dump())
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return ClassroomResourceOut.model_validate(row)


# --- Lectures, Publications, Initiatives ---
@router.post('/lectures', response_model=LectureOut)
async def create_lecture(payload: LectureIn, db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    row = LectureSeries(**payload.model_dump())
    db.add(row)
    await db.commit()
    await db.refresh(row)
    invalidate_public_cache()
    return LectureOut.model_validate(row)


@router.delete('/lectures/{lecture_id}')
async def delete_lecture(lecture_id: int, db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    row = await db.get(LectureSeries, lecture_id)
    if not row:
        raise HTTPException(status_code=404, detail='Lecture not found')
    await db.delete(row)
    await db.commit()
    return {'deleted': True}


@router.post('/publications', response_model=PublicationOut)
async def create_publication(
    payload: PublicationIn, db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)
):
    row = Publication(**payload.model_dump())
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return PublicationOut.model_validate(row)


@router.delete('/publications/{pub_id}')
async def delete_publication(pub_id: int, db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    row = await db.get(Publication, pub_id)
    if not row:
        raise HTTPException(status_code=404, detail='Publication not found')
    await db.delete(row)
    await db.commit()
    return {'deleted': True}


@router.post('/initiatives', response_model=InitiativeOut)
async def create_initiative(
    payload: InitiativeIn, db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)
):
    row = Initiative(**payload.model_dump())
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return InitiativeOut.model_validate(row)


@router.delete('/initiatives/{init_id}')
async def delete_initiative(init_id: int, db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    row = await db.get(Initiative, init_id)
    if not row:
        raise HTTPException(status_code=404, detail='Initiative not found')
    await db.delete(row)
    await db.commit()
    return {'deleted': True}


# --- Moderation Queue ---
@router.get('/moderation')
async def get_moderation_queue(db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    presentations = (await db.scalars(select(Presentation).order_by(Presentation.id.desc()))).all()
    testimonials = (await db.scalars(select(Testimonial).order_by(Testimonial.id.desc()))).all()
    alumni = (await db.scalars(select(AlumniProfile).order_by(AlumniProfile.id.desc()))).all()
    return {
        'presentations': [PresentationOut.model_validate(p) for p in presentations],
        'testimonials': [TestimonialOut.model_validate(t) for t in testimonials],
        'alumni': [AlumniOut.model_validate(a) for a in alumni],
    }


@router.patch('/presentations/{pres_id}', response_model=PresentationOut)
async def moderate_presentation(
    pres_id: int,
    payload: PresentationModerate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    row = await db.get(Presentation, pres_id)
    if not row:
        raise HTTPException(status_code=404, detail='Presentation not found')
    if payload.status is not None:
        row.status = payload.status
    if payload.is_best_pick is not None:
        row.is_best_pick = payload.is_best_pick
    await db.commit()
    await db.refresh(row)
    invalidate_public_cache()
    return PresentationOut.model_validate(row)


@router.delete('/presentations/{pres_id}')
async def delete_presentation(pres_id: int, db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    row = await db.get(Presentation, pres_id)
    if not row:
        raise HTTPException(status_code=404, detail='Presentation not found')
    await db.delete(row)
    await db.commit()
    invalidate_public_cache()
    return {'deleted': True}


@router.patch('/testimonials/{test_id}', response_model=TestimonialOut)
async def moderate_testimonial(
    test_id: int,
    payload: ModerationDecision,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    row = await db.get(Testimonial, test_id)
    if not row:
        raise HTTPException(status_code=404, detail='Testimonial not found')
    row.status = payload.status
    await db.commit()
    await db.refresh(row)
    invalidate_public_cache()
    return TestimonialOut.model_validate(row)


@router.delete('/testimonials/{test_id}')
async def delete_testimonial(test_id: int, db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    row = await db.get(Testimonial, test_id)
    if not row:
        raise HTTPException(status_code=404, detail='Testimonial not found')
    await db.delete(row)
    await db.commit()
    invalidate_public_cache()
    return {'deleted': True}


@router.patch('/alumni/{alumni_id}', response_model=AlumniOut)
async def moderate_alumni(
    alumni_id: int,
    payload: ModerationDecision,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    row = await db.get(AlumniProfile, alumni_id)
    if not row:
        raise HTTPException(status_code=404, detail='Alumni profile not found')
    row.status = payload.status
    await db.commit()
    await db.refresh(row)
    invalidate_public_cache()
    return AlumniOut.model_validate(row)


@router.delete('/alumni/{alumni_id}')
async def delete_alumni(alumni_id: int, db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    row = await db.get(AlumniProfile, alumni_id)
    if not row:
        raise HTTPException(status_code=404, detail='Alumni profile not found')
    await db.delete(row)
    await db.commit()
    invalidate_public_cache()
    return {'deleted': True}


# --- Invites (Brevo Transactional Email) ---
@router.get('/invites', response_model=list[InviteOut])
async def list_invites(db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    rows = (await db.scalars(select(Invite).order_by(Invite.id.desc()))).all()
    return [InviteOut.model_validate(r) for r in rows]


@router.post('/invites', status_code=status.HTTP_201_CREATED)
async def create_invite(
    payload: InviteCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    token = secrets.token_urlsafe(24)
    invite = Invite(
        email=payload.email.lower(),
        full_name=payload.full_name,
        role=payload.role,
        batch_id=payload.batch_id,
        token=token,
        expires_at=datetime.now(timezone.utc) + timedelta(days=14),
    )
    db.add(invite)
    await db.commit()
    await db.refresh(invite)

    settings = get_settings()
    invite_link = f'{settings.frontend_url}/portal?invite={token}'
    html = f"""
    <div style="font-family: Georgia, serif; color: #14213D; max-width: 560px; margin: auto; padding: 24px; border: 1px solid #e2d9c8;">
      <h2 style="margin-bottom: 8px;">Welcome to NAMITRA — Academic Universe</h2>
      <p>Dear {payload.full_name or 'Learner'},</p>
      <p>Prof. Namita Tiwari has invited you to join <strong>NAMITRA</strong> as a verified <strong>{payload.role.title()}</strong>.</p>
      <p style="margin: 24px 0;">
        <a href="{invite_link}" style="background:#14213D;color:#FAF7F2;padding:12px 20px;text-decoration:none;border-radius:6px;font-weight:bold;">
          Accept Your Invite
        </a>
      </p>
      <p style="font-size:12px;color:#64748B;">Or copy this link: {invite_link}</p>
    </div>
    """

    email_result = await send_transactional_email(
        to_email=invite.email,
        to_name=invite.full_name or invite.email,
        subject='Your Invite to NAMITRA — Prof. Namita Tiwari Academic Universe',
        html_content=html,
    )
    return {'invite': InviteOut.model_validate(invite), 'email_status': email_result}


# --- Users & Student-to-Alumni Promotion ---
@router.get('/users', response_model=list[UserOut])
async def list_users(db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    rows = (await db.scalars(select(User).order_by(User.id.desc()))).all()
    return [UserOut.model_validate(r) for r in rows]


@router.patch('/users/{user_id}/promote-alumni', response_model=UserOut)
async def promote_student_to_alumni(
    user_id: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail='User not found')
    if user.role == 'admin':
        raise HTTPException(status_code=400, detail='Cannot change Faculty Admin role')
    user.role = 'alumni'
    await db.commit()
    await db.refresh(user)
    return UserOut.model_validate(user)


from pydantic import BaseModel


class EnrollIn(BaseModel):
    user_id: int


class UserBatchIn(BaseModel):
    batch_id: int | None = None


@router.patch('/users/{user_id}/batch', response_model=UserOut)
async def assign_user_batch(
    user_id: int,
    payload: UserBatchIn,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail='User not found')
    user.batch_id = payload.batch_id
    await db.commit()
    await db.refresh(user)
    return UserOut.model_validate(user)


@router.get('/enrollments')
async def list_enrollments(db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    rows = (await db.scalars(select(CourseEnrollment).order_by(CourseEnrollment.id.desc()))).all()
    return [{'id': r.id, 'course_id': r.course_id, 'user_id': r.user_id} for r in rows]


@router.post('/courses/{course_id}/enroll')
async def enroll_student(
    course_id: int,
    payload: EnrollIn,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    existing = await db.scalar(
        select(CourseEnrollment).where(
            CourseEnrollment.course_id == course_id,
            CourseEnrollment.user_id == payload.user_id,
        )
    )
    if existing:
        return {'id': existing.id, 'course_id': course_id, 'user_id': payload.user_id}
    row = CourseEnrollment(course_id=course_id, user_id=payload.user_id)
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return {'id': row.id, 'course_id': row.course_id, 'user_id': row.user_id}


@router.delete('/courses/{course_id}/enroll/{user_id}')
async def unenroll_student(
    course_id: int,
    user_id: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    row = await db.scalar(
        select(CourseEnrollment).where(
            CourseEnrollment.course_id == course_id,
            CourseEnrollment.user_id == user_id,
        )
    )
    if row:
        await db.delete(row)
        await db.commit()
    return {'deleted': True}


@router.post('/batches/{batch_id}/promote-alumni')
async def promote_batch_to_alumni(
    batch_id: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    students = (
        await db.scalars(select(User).where(User.batch_id == batch_id, User.role == 'student'))
    ).all()
    for s in students:
        s.role = 'alumni'
    await db.commit()
    return {'promoted_count': len(students)}
