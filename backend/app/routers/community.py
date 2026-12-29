from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.database import get_db
from app.models import (
    AlumniProfile,
    Course,
    CourseEnrollment,
    ForumReply,
    ForumThread,
    MentorshipRequest,
    Presentation,
    Testimonial,
    User,
)
from app.schemas import (
    AlumniOut,
    AlumniUpdateIn,
    CourseOut,
    PresentationIn,
    PresentationOut,
    TestimonialIn,
    TestimonialOut,
)
from app.services.auth import get_current_user
from app.services.email import send_transactional_email

router = APIRouter(prefix='/api/community', tags=['Student & Alumni Community'])


class ForumThreadIn(BaseModel):
    batch_label: str = 'All Batches'
    topic: str = 'Peer Learning'
    title: str
    body: str


class ForumReplyIn(BaseModel):
    body: str


class MentorshipIn(BaseModel):
    mentor_id: int
    topic: str
    message: str


class MentorshipDecision(BaseModel):
    status: str  # accepted | declined
    mentor_note: str = ''


@router.get('/my-courses', response_model=list[CourseOut])
async def list_my_enrolled_courses(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role == 'admin':
        rows = (
            await db.scalars(select(Course).options(selectinload(Course.resources)).order_by(Course.id))
        ).all()
        return [CourseOut.model_validate(r) for r in rows]

    rows = (
        await db.scalars(
            select(Course)
            .join(CourseEnrollment, CourseEnrollment.course_id == Course.id)
            .where(CourseEnrollment.user_id == current_user.id)
            .options(selectinload(Course.resources))
            .order_by(Course.id)
        )
    ).all()
    return [CourseOut.model_validate(r) for r in rows]


@router.post('/presentations', response_model=PresentationOut)
async def submit_presentation(
    payload: PresentationIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    row = Presentation(
        author_id=current_user.id,
        student_name=payload.student_name or current_user.full_name,
        batch_label=payload.batch_label,
        subject=payload.subject,
        category=payload.category,
        title=payload.title,
        abstract=payload.abstract,
        file_url=payload.file_url,
        video_url=payload.video_url,
        consent_public=payload.consent_public,
        status='approved' if current_user.role == 'admin' else 'pending',
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return PresentationOut.model_validate(row)


@router.post('/testimonials', response_model=TestimonialOut)
async def submit_testimonial(
    payload: TestimonialIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    row = Testimonial(
        author_id=current_user.id,
        name=current_user.full_name,
        batch_label=payload.batch_label,
        role_label=payload.role_label or current_user.role.title(),
        course_name=payload.course_name,
        quote=payload.quote,
        testimonial_type=payload.testimonial_type,
        video_url=payload.video_url,
        consent_public=payload.consent_public,
        status='approved' if current_user.role == 'admin' else 'pending',
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return TestimonialOut.model_validate(row)


@router.get('/alumni/me', response_model=AlumniOut | None)
async def get_my_alumni_profile(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    row = await db.scalar(select(AlumniProfile).where(AlumniProfile.user_id == current_user.id))
    return AlumniOut.model_validate(row) if row else None


@router.put('/alumni/me', response_model=AlumniOut)
async def upsert_my_alumni_profile(
    payload: AlumniUpdateIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    row = await db.scalar(select(AlumniProfile).where(AlumniProfile.user_id == current_user.id))
    if not row:
        row = AlumniProfile(
            user_id=current_user.id,
            name=current_user.full_name,
            **payload.model_dump(),
            status='approved' if current_user.role == 'admin' else 'pending',
        )
        db.add(row)
    else:
        for field, value in payload.model_dump().items():
            setattr(row, field, value)
    await db.commit()
    await db.refresh(row)
    return AlumniOut.model_validate(row)


@router.get('/forum')
async def list_forum_threads(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    rows = (
        await db.scalars(
            select(ForumThread)
            .where(ForumThread.status == 'approved')
            .options(selectinload(ForumThread.replies))
            .order_by(ForumThread.is_pinned.desc(), ForumThread.id.desc())
        )
    ).all()
    return [
        {
            'id': t.id,
            'batch_label': t.batch_label,
            'topic': t.topic,
            'title': t.title,
            'body': t.body,
            'is_pinned': t.is_pinned,
            'created_at': t.created_at,
            'replies': [{'id': r.id, 'body': r.body, 'created_at': r.created_at} for r in t.replies],
        }
        for t in rows
    ]


@router.post('/forum')
async def create_forum_thread(
    payload: ForumThreadIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    row = ForumThread(author_id=current_user.id, **payload.model_dump())
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return {'id': row.id, 'title': row.title}


@router.post('/forum/{thread_id}/replies')
async def reply_forum_thread(
    thread_id: int,
    payload: ForumReplyIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    thread = await db.get(ForumThread, thread_id)
    if not thread:
        raise HTTPException(status_code=404, detail='Thread not found')
    reply = ForumReply(thread_id=thread_id, author_id=current_user.id, body=payload.body)
    db.add(reply)
    await db.commit()
    return {'id': reply.id, 'body': reply.body}


@router.get('/mentorship')
async def list_my_mentorship_requests(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = (
        await db.scalars(
            select(MentorshipRequest)
            .where(or_(MentorshipRequest.student_id == current_user.id, MentorshipRequest.mentor_id == current_user.id))
            .order_by(MentorshipRequest.id.desc())
        )
    ).all()
    return [
        {
            'id': r.id,
            'student_id': r.student_id,
            'mentor_id': r.mentor_id,
            'topic': r.topic,
            'message': r.message,
            'status': r.status,
            'mentor_note': r.mentor_note,
            'created_at': r.created_at,
        }
        for r in rows
    ]


@router.post('/mentorship')
async def request_mentorship(
    payload: MentorshipIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    mentor = await db.get(User, payload.mentor_id)
    if not mentor:
        raise HTTPException(status_code=404, detail='Mentor not found')
    req = MentorshipRequest(
        student_id=current_user.id,
        mentor_id=payload.mentor_id,
        topic=payload.topic,
        message=payload.message,
    )
    db.add(req)
    await db.commit()
    await db.refresh(req)

    await send_transactional_email(
        to_email=mentor.email,
        to_name=mentor.full_name,
        subject=f'NAMITRA Mentorship Request: {payload.topic}',
        html_content=f'<p><strong>{current_user.full_name}</strong> requested mentorship on <em>{payload.topic}</em>.</p><p>{payload.message}</p>',
    )
    return {'id': req.id, 'status': req.status}


@router.patch('/mentorship/{req_id}')
async def respond_mentorship(
    req_id: int,
    payload: MentorshipDecision,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    req = await db.get(MentorshipRequest, req_id)
    if not req or req.mentor_id != current_user.id:
        raise HTTPException(status_code=404, detail='Mentorship request not found')
    req.status = payload.status
    req.mentor_note = payload.mentor_note
    await db.commit()
    return {'id': req.id, 'status': req.status}
