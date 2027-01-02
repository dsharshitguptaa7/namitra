from datetime import datetime, timedelta, timezone
from io import BytesIO
import secrets
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import StreamingResponse
import openpyxl
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.config import get_settings
from app.database import get_db
from app.models import (
    AlumniProfile,
    AssignmentSubmission,
    Batch,
    ClassroomResource,
    Course,
    CourseAnnouncement,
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
    await db.flush()
    if row.batch_id is not None:
        batch_students = (
            await db.scalars(
                select(User).where(User.batch_id == row.batch_id, User.role == 'student')
            )
        ).all()
        for student in batch_students:
            db.add(CourseEnrollment(course_id=row.id, user_id=student.id))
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


@router.get('/invites/template.xlsx')
async def download_invite_excel_template(_: User = Depends(require_admin)):
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = 'Student Invites'
    ws.append(['full_name', 'email', 'role'])
    ws.append(['Aarav Sharma', 'aarav.sharma@example.com', 'student'])
    ws.append(['Meera Nair', 'meera.nair@example.com', 'alumni'])
    buf = BytesIO()
    wb.save(buf)
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        headers={'Content-Disposition': 'attachment; filename="namitra-invites-template.xlsx"'},
    )


@router.post('/invites/bulk-excel')
async def bulk_invite_from_excel(
    file: UploadFile = File(...),
    batch_id: int | None = Form(None),
    default_role: str = Form('student'),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    if not (file.filename or '').lower().endswith(('.xlsx', '.xlsm')):
        raise HTTPException(status_code=400, detail='Please upload a valid Excel (.xlsx) file')
    raw = await file.read()
    try:
        wb = openpyxl.load_workbook(BytesIO(raw), data_only=True)
    except Exception as exc:
        raise HTTPException(status_code=400, detail='Could not read Excel workbook') from exc

    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    if not rows:
        raise HTTPException(status_code=400, detail='Excel sheet is empty')

    header = [str(c).strip().lower() if c is not None else '' for c in rows[0]]
    name_idx = header.index('full_name') if 'full_name' in header else (header.index('name') if 'name' in header else 0)
    email_idx = header.index('email') if 'email' in header else 1
    role_idx = header.index('role') if 'role' in header else None

    settings = get_settings()
    invited_count = 0
    skipped_count = 0
    errors: list[str] = []

    for row_num, row in enumerate(rows[1:], start=2):
        if not row or len(row) <= email_idx:
            continue
        email_val = str(row[email_idx] or '').strip().lower()
        if not email_val or '@' not in email_val:
            if any(row):
                skipped_count += 1
                errors.append(f'Row {row_num}: invalid or missing email')
            continue
        full_name_val = str(row[name_idx] or '').strip() if len(row) > name_idx else ''
        role_val = (
            str(row[role_idx] or '').strip().lower()
            if role_idx is not None and len(row) > role_idx and row[role_idx]
            else default_role
        )
        if role_val not in ('student', 'alumni'):
            role_val = default_role

        existing_user = await db.scalar(select(User).where(User.email == email_val))
        if existing_user:
            skipped_count += 1
            continue

        token = secrets.token_urlsafe(24)
        invite = Invite(
            email=email_val,
            full_name=full_name_val,
            role=role_val,
            batch_id=batch_id,
            token=token,
            expires_at=datetime.now(timezone.utc) + timedelta(days=14),
        )
        db.add(invite)
        await db.commit()

        invite_link = f'{settings.frontend_url}/portal?invite={token}'
        html = f"""
        <div style="font-family: Georgia, serif; color: #14213D; max-width: 560px; margin: auto; padding: 24px; border: 1px solid #e2d9c8;">
          <h2 style="margin-bottom: 8px;">Welcome to NAMITRA — Academic Universe</h2>
          <p>Dear {full_name_val or 'Learner'},</p>
          <p>Prof. Namita Tiwari has invited you to join <strong>NAMITRA</strong> as a verified <strong>{role_val.title()}</strong>.</p>
          <p style="margin: 24px 0;">
            <a href="{invite_link}" style="background:#14213D;color:#FAF7F2;padding:12px 20px;text-decoration:none;border-radius:6px;font-weight:bold;">
              Accept Your Invite
            </a>
          </p>
          <p style="font-size:12px;color:#64748B;">Or copy this link: {invite_link}</p>
        </div>
        """
        await send_transactional_email(
            to_email=email_val,
            to_name=full_name_val or email_val,
            subject='Your Invite to NAMITRA — Prof. Namita Tiwari Academic Universe',
            html_content=html,
        )
        invited_count += 1

    return {'invited_count': invited_count, 'skipped_count': skipped_count, 'errors': errors[:10]}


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
    if payload.batch_id is not None and user.role == 'student':
        batch_courses = (
            await db.scalars(select(Course).where(Course.batch_id == payload.batch_id))
        ).all()
        for course in batch_courses:
            existing_en = await db.scalar(
                select(CourseEnrollment).where(
                    CourseEnrollment.course_id == course.id,
                    CourseEnrollment.user_id == user.id,
                )
            )
            if not existing_en:
                db.add(CourseEnrollment(course_id=course.id, user_id=user.id))
    await db.commit()
    await db.refresh(user)
    invalidate_public_cache()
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


class SubmissionReviewIn(BaseModel):
    grade: str = ''
    feedback: str = ''


@router.get('/submissions')
async def list_assignment_submissions(db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    rows = (
        await db.scalars(select(AssignmentSubmission).order_by(AssignmentSubmission.submitted_at.desc()))
    ).all()
    out = []
    for r in rows:
        student = await db.get(User, r.student_id)
        course = await db.get(Course, r.course_id)
        resource = await db.get(ClassroomResource, r.resource_id)
        out.append({
            'id': r.id,
            'resource_id': r.resource_id,
            'assignment_title': resource.title if resource else f'Assignment #{r.resource_id}',
            'course_id': r.course_id,
            'course_code': course.code if course else '',
            'student_id': r.student_id,
            'student_name': student.full_name if student else f'Student #{r.student_id}',
            'student_email': student.email if student else '',
            'file_url': r.file_url,
            'notes': r.notes,
            'status': r.status,
            'grade': r.grade,
            'feedback': r.feedback,
            'submitted_at': r.submitted_at.isoformat() if r.submitted_at else None,
        })
    return out


@router.patch('/submissions/{submission_id}/review')
async def review_assignment_submission(
    submission_id: int,
    payload: SubmissionReviewIn,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    sub = await db.get(AssignmentSubmission, submission_id)
    if not sub:
        raise HTTPException(status_code=404, detail='Submission not found')
    sub.grade = payload.grade
    sub.feedback = payload.feedback
    sub.status = 'reviewed'
    sub.reviewed_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(sub)

    student = await db.get(User, sub.student_id)
    resource = await db.get(ClassroomResource, sub.resource_id)
    if student and student.email:
        html = f"""
        <div style="font-family:Georgia,serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="color:#14213D;">Assignment Reviewed — NAMITRA</h2>
          <p>Dear {student.full_name},</p>
          <p>Prof. Namita Tiwari has reviewed your submission for <strong>{resource.title if resource else 'Assignment'}</strong>.</p>
          <p><strong>Grade:</strong> {sub.grade or 'Reviewed'}</p>
          <p><strong>Feedback:</strong> {sub.feedback or 'Well done.'}</p>
        </div>
        """
        await send_transactional_email(
            to_email=student.email,
            to_name=student.full_name,
            subject=f"Assignment Reviewed: {resource.title if resource else 'NAMITRA'}",
            html_content=html,
        )
    return {'id': sub.id, 'status': sub.status, 'grade': sub.grade, 'feedback': sub.feedback}


class CourseAnnouncementIn(BaseModel):
    course_id: int
    title: str
    body: str = ''
    is_pinned: bool = True


@router.get('/announcements')
async def list_all_announcements(db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    rows = (
        await db.scalars(
            select(CourseAnnouncement).order_by(CourseAnnouncement.is_pinned.desc(), CourseAnnouncement.created_at.desc())
        )
    ).all()
    out = []
    for r in rows:
        course = await db.get(Course, r.course_id)
        out.append({
            'id': r.id,
            'course_id': r.course_id,
            'course_code': course.code if course else '',
            'course_title': course.title if course else '',
            'title': r.title,
            'body': r.body,
            'is_pinned': r.is_pinned,
            'created_at': r.created_at.isoformat() if r.created_at else None,
        })
    return out


@router.post('/announcements')
async def create_announcement(
    payload: CourseAnnouncementIn,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    row = CourseAnnouncement(**payload.model_dump())
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return {
        'id': row.id,
        'course_id': row.course_id,
        'title': row.title,
        'body': row.body,
        'is_pinned': row.is_pinned,
    }


@router.delete('/announcements/{announcement_id}')
async def delete_announcement(
    announcement_id: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    row = await db.get(CourseAnnouncement, announcement_id)
    if not row:
        raise HTTPException(status_code=404, detail='Announcement not found')
    await db.delete(row)
    await db.commit()
    return {'deleted': True}
