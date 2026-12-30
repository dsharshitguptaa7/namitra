from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.database import get_db
from app.models import (
    AlumniPost,
    AlumniProfile,
    AssignmentSubmission,
    Batch,
    ClassroomResource,
    Course,
    CourseAnnouncement,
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
    session_time: str = ''
    meeting_link: str = ''


class AssignmentSubmitIn(BaseModel):
    file_url: str
    notes: str = ''


@router.get('/my-submissions')
async def list_my_submissions(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = (
        await db.scalars(
            select(AssignmentSubmission)
            .where(AssignmentSubmission.student_id == current_user.id)
            .order_by(AssignmentSubmission.submitted_at.desc())
        )
    ).all()
    return [
        {
            'id': r.id,
            'resource_id': r.resource_id,
            'course_id': r.course_id,
            'file_url': r.file_url,
            'notes': r.notes,
            'status': r.status,
            'grade': r.grade,
            'feedback': r.feedback,
            'submitted_at': r.submitted_at.isoformat() if r.submitted_at else None,
            'reviewed_at': r.reviewed_at.isoformat() if r.reviewed_at else None,
        }
        for r in rows
    ]


@router.post('/assignments/{resource_id}/submit')
async def submit_assignment(
    resource_id: int,
    payload: AssignmentSubmitIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resource = await db.get(ClassroomResource, resource_id)
    if not resource:
        raise HTTPException(status_code=404, detail='Assignment not found')
    if current_user.role != 'admin':
        enrolled = await db.scalar(
            select(CourseEnrollment).where(
                CourseEnrollment.course_id == resource.course_id,
                CourseEnrollment.user_id == current_user.id,
            )
        )
        if not enrolled:
            raise HTTPException(status_code=403, detail='You are not enrolled in this course')

    existing = await db.scalar(
        select(AssignmentSubmission).where(
            AssignmentSubmission.resource_id == resource_id,
            AssignmentSubmission.student_id == current_user.id,
        )
    )
    if existing:
        existing.file_url = payload.file_url
        existing.notes = payload.notes
        existing.status = 'submitted'
        await db.commit()
        await db.refresh(existing)
        row = existing
    else:
        row = AssignmentSubmission(
            resource_id=resource_id,
            course_id=resource.course_id,
            student_id=current_user.id,
            file_url=payload.file_url,
            notes=payload.notes,
            status='submitted',
        )
        db.add(row)
        await db.commit()
        await db.refresh(row)

    return {
        'id': row.id,
        'resource_id': row.resource_id,
        'course_id': row.course_id,
        'file_url': row.file_url,
        'notes': row.notes,
        'status': row.status,
        'grade': row.grade,
        'feedback': row.feedback,
    }


class AlumniPostIn(BaseModel):
    post_type: str = 'Update'
    title: str
    content: str
    image_url: str = ''
    external_link: str = ''


@router.get('/feed')
async def list_alumni_feed(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = (await db.scalars(select(AlumniPost).order_by(AlumniPost.created_at.desc()))).all()
    return [
        {
            'id': p.id,
            'author_id': p.author_id,
            'author_name': p.author_name,
            'author_headline': p.author_headline,
            'batch_label': p.batch_label,
            'post_type': p.post_type,
            'title': p.title,
            'content': p.content,
            'image_url': p.image_url,
            'external_link': p.external_link,
            'likes_count': len(p.liked_by or []),
            'liked_by_me': current_user.id in (p.liked_by or []),
            'can_delete': current_user.id == p.author_id or current_user.role == 'admin',
            'created_at': p.created_at.isoformat() if p.created_at else None,
        }
        for p in rows
    ]


@router.post('/feed')
async def create_alumni_post(
    payload: AlumniPostIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in ('alumni', 'admin'):
        raise HTTPException(status_code=403, detail='Only Alumni or Faculty Admin can publish feed updates')

    headline = 'Faculty Mentor' if current_user.role == 'admin' else 'Verified Alumni'
    batch_label = ''
    if current_user.role == 'alumni':
        ap = await db.scalar(select(AlumniProfile).where(AlumniProfile.user_id == current_user.id))
        if ap:
            headline = f'{ap.designation} • {ap.organization}'.strip(' •')
            batch_label = ap.batch_label
    if not batch_label and current_user.batch_id:
        b = await db.get(Batch, current_user.batch_id)
        if b:
            batch_label = b.label

    post = AlumniPost(
        author_id=current_user.id,
        author_name=current_user.full_name,
        author_headline=headline,
        batch_label=batch_label,
        post_type=payload.post_type,
        title=payload.title,
        content=payload.content,
        image_url=payload.image_url.strip(),
        external_link=payload.external_link.strip(),
        liked_by=[],
    )
    db.add(post)
    await db.commit()
    await db.refresh(post)
    return {'id': post.id, 'created': True}


@router.post('/feed/{post_id}/like')
async def toggle_like_post(
    post_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    post = await db.get(AlumniPost, post_id)
    if not post:
        raise HTTPException(status_code=404, detail='Post not found')
    liked = list(post.liked_by or [])
    if current_user.id in liked:
        liked.remove(current_user.id)
        liked_by_me = False
    else:
        liked.append(current_user.id)
        liked_by_me = True
    post.liked_by = liked
    await db.commit()
    return {'likes_count': len(liked), 'liked_by_me': liked_by_me}


@router.delete('/feed/{post_id}')
async def delete_alumni_post(
    post_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    post = await db.get(AlumniPost, post_id)
    if not post:
        raise HTTPException(status_code=404, detail='Post not found')
    if current_user.id != post.author_id and current_user.role != 'admin':
        raise HTTPException(status_code=403, detail='Not authorized to delete this post')
    await db.delete(post)
    await db.commit()
    return {'deleted': True}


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


@router.get('/my-announcements')
async def list_my_announcements(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role == 'admin':
        rows = (
            await db.scalars(
                select(CourseAnnouncement).order_by(
                    CourseAnnouncement.is_pinned.desc(), CourseAnnouncement.created_at.desc()
                )
            )
        ).all()
    else:
        rows = (
            await db.scalars(
                select(CourseAnnouncement)
                .join(CourseEnrollment, CourseEnrollment.course_id == CourseAnnouncement.course_id)
                .where(CourseEnrollment.user_id == current_user.id)
                .order_by(CourseAnnouncement.is_pinned.desc(), CourseAnnouncement.created_at.desc())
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
    out = []
    for r in rows:
        st = await db.get(User, r.student_id)
        mn = await db.get(User, r.mentor_id)
        out.append({
            'id': r.id,
            'student_id': r.student_id,
            'student_name': st.full_name if st else '',
            'mentor_id': r.mentor_id,
            'mentor_name': mn.full_name if mn else '',
            'topic': r.topic,
            'message': r.message,
            'status': r.status,
            'mentor_note': r.mentor_note,
            'session_time': r.session_time,
            'meeting_link': r.meeting_link,
            'created_at': r.created_at,
        })
    return out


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
    req.session_time = payload.session_time.strip()
    req.meeting_link = payload.meeting_link.strip()
    await db.commit()

    if payload.status == 'accepted':
        student = await db.get(User, req.student_id)
        if student and student.email:
            meet_html = (
                f'<p><strong>Meeting Link:</strong> <a href="{req.meeting_link}">{req.meeting_link}</a></p>'
                if req.meeting_link
                else ''
            )
            time_html = f'<p><strong>Scheduled Time:</strong> {req.session_time}</p>' if req.session_time else ''
            await send_transactional_email(
                to_email=student.email,
                to_name=student.full_name,
                subject=f'Mentorship Session Confirmed: {req.topic}',
                html_content=(
                    f'<p>Dear {student.full_name},</p>'
                    f'<p><strong>{current_user.full_name}</strong> accepted your mentorship request on <em>{req.topic}</em>.</p>'
                    f'{time_html}{meet_html}'
                    f'<p>{req.mentor_note}</p>'
                ),
            )
    return {
        'id': req.id,
        'status': req.status,
        'session_time': req.session_time,
        'meeting_link': req.meeting_link,
    }
