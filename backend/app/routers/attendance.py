from datetime import datetime, timedelta, timezone
import hashlib
import hmac
from io import BytesIO
import secrets
import time
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
import openpyxl
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.config import get_settings
from app.database import get_db
from app.models import AttendanceRecord, AttendanceSession, Course, CourseEnrollment, User
from app.services.auth import get_current_user, require_admin

router = APIRouter(prefix='/api/attendance', tags=['Smart Attendance'])

ROTATION_SECONDS = 20


def compute_rotating_code(secret_seed: str, window_offset: int = 0) -> str:
    step = int(time.time() // ROTATION_SECONDS) + window_offset
    digest = hmac.new(secret_seed.encode('utf-8'), str(step).encode('utf-8'), hashlib.sha256).hexdigest()
    return str(int(digest[:8], 16) % 1000000).zfill(6)


def seconds_remaining() -> int:
    return ROTATION_SECONDS - (int(time.time()) % ROTATION_SECONDS)


def _session_is_live(session: AttendanceSession) -> bool:
    if not session.is_active:
        return False
    now = datetime.now(timezone.utc)
    exp = session.expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    return now <= exp


class CreateSessionIn(BaseModel):
    course_id: int
    title: str = ''
    duration_minutes: int = 5
    mode: str = 'live'  # live | manual


class ManualMarkIn(BaseModel):
    student_id: int
    status: str = 'present'  # present | absent


class StudentMarkIn(BaseModel):
    session_id: int
    code: str
    device_id: str = ''


@router.post('/sessions')
async def create_attendance_session(
    payload: CreateSessionIn,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    course = await db.get(Course, payload.course_id)
    if not course:
        raise HTTPException(status_code=404, detail='Course not found')

    now = datetime.now(timezone.utc)
    is_live = payload.mode != 'manual'
    mins = max(1, min(120, payload.duration_minutes))
    row = AttendanceSession(
        course_id=payload.course_id,
        title=payload.title.strip() or f"{course.code} • {now.strftime('%d %b %Y')}",
        session_date=now.strftime('%Y-%m-%d'),
        secret_seed=secrets.token_hex(16),
        is_active=is_live,
        expires_at=now + timedelta(minutes=mins) if is_live else now,
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)

    settings = get_settings()
    code = compute_rotating_code(row.secret_seed) if is_live else ''
    qr_url = f"{settings.frontend_url.rstrip('/')}/portal?att_session={row.id}&att_code={code}" if is_live else ''
    return {
        'id': row.id,
        'course_id': row.course_id,
        'title': row.title,
        'session_date': row.session_date,
        'is_active': row.is_active,
        'live_code': code,
        'seconds_remaining': seconds_remaining() if is_live else 0,
        'qr_url': qr_url,
    }


async def _get_course_students(db: AsyncSession, course_id: int) -> list[User]:
    """Return all students enrolled in a course directly or via its assigned batch."""
    course = await db.get(Course, course_id)
    students_by_id: dict[int, User] = {}
    enrollments = (
        await db.scalars(select(CourseEnrollment).where(CourseEnrollment.course_id == course_id))
    ).all()
    for en in enrollments:
        st = await db.get(User, en.user_id)
        if st:
            students_by_id[st.id] = st
    if course and course.batch_id is not None:
        batch_students = (
            await db.scalars(
                select(User).where(User.batch_id == course.batch_id, User.role == 'student')
            )
        ).all()
        for st in batch_students:
            students_by_id.setdefault(st.id, st)
    return sorted(students_by_id.values(), key=lambda u: (u.full_name or '').lower())


@router.get('/courses/{course_id}/sessions')
async def list_course_sessions(
    course_id: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    sessions = (
        await db.scalars(
            select(AttendanceSession)
            .where(AttendanceSession.course_id == course_id)
            .order_by(AttendanceSession.created_at.desc())
        )
    ).all()
    enrolled_count = len(await _get_course_students(db, course_id))
    settings = get_settings()
    out = []
    for s in sessions:
        records = (
            await db.scalars(
                select(AttendanceRecord).where(
                    AttendanceRecord.session_id == s.id,
                    AttendanceRecord.status == 'present',
                )
            )
        ).all()
        live = _session_is_live(s)
        code = compute_rotating_code(s.secret_seed) if live else ''
        out.append({
            'id': s.id,
            'course_id': s.course_id,
            'title': s.title,
            'session_date': s.session_date,
            'is_active': live,
            'expires_at': s.expires_at.isoformat() if s.expires_at else None,
            'present_count': len(records),
            'enrolled_count': enrolled_count,
            'live_code': code,
            'seconds_remaining': seconds_remaining() if live else 0,
            'qr_url': f"{settings.frontend_url.rstrip('/')}/portal?att_session={s.id}&att_code={code}" if live else '',
        })
    return out


@router.get('/sessions/{session_id}/roster')
async def get_session_roster(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    session = await db.get(AttendanceSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail='Session not found')

    course_students = await _get_course_students(db, session.course_id)
    records = (
        await db.scalars(select(AttendanceRecord).where(AttendanceRecord.session_id == session_id))
    ).all()
    rec_by_student = {r.student_id: r for r in records}

    roster = []
    for st in course_students:
        rec = rec_by_student.get(st.id)
        roster.append({
            'student_id': st.id,
            'full_name': st.full_name,
            'email': st.email,
            'status': rec.status if rec else 'absent',
            'marked_by': rec.marked_by if rec else '',
            'marked_at': rec.marked_at.isoformat() if rec and rec.marked_at else None,
        })

    live = _session_is_live(session)
    code = compute_rotating_code(session.secret_seed) if live else ''
    settings = get_settings()
    return {
        'session': {
            'id': session.id,
            'course_id': session.course_id,
            'title': session.title,
            'session_date': session.session_date,
            'is_active': live,
            'live_code': code,
            'seconds_remaining': seconds_remaining() if live else 0,
            'qr_url': f"{settings.frontend_url.rstrip('/')}/portal?att_session={session.id}&att_code={code}" if live else '',
        },
        'roster': roster,
    }


@router.patch('/sessions/{session_id}/mark')
async def faculty_mark_attendance(
    session_id: int,
    payload: ManualMarkIn,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    session = await db.get(AttendanceSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail='Session not found')
    status_val = 'present' if payload.status == 'present' else 'absent'

    rec = await db.scalar(
        select(AttendanceRecord).where(
            AttendanceRecord.session_id == session_id,
            AttendanceRecord.student_id == payload.student_id,
        )
    )
    if rec:
        rec.status = status_val
        rec.marked_by = 'faculty'
    else:
        rec = AttendanceRecord(
            session_id=session_id,
            student_id=payload.student_id,
            status=status_val,
            marked_by='faculty',
            device_hash='',
        )
        db.add(rec)
    await db.commit()
    return {'session_id': session_id, 'student_id': payload.student_id, 'status': status_val}


@router.post('/sessions/{session_id}/close')
async def close_attendance_session(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    session = await db.get(AttendanceSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail='Session not found')
    session.is_active = False
    await db.commit()
    return {'closed': True}


@router.delete('/sessions/{session_id}')
async def delete_attendance_session(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    session = await db.get(AttendanceSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail='Session not found')
    await db.delete(session)
    await db.commit()
    return {'deleted': True}


@router.get('/courses/{course_id}/export.xlsx')
async def export_course_attendance_excel(
    course_id: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    course = await db.get(Course, course_id)
    if not course:
        raise HTTPException(status_code=404, detail='Course not found')

    sessions = (
        await db.scalars(
            select(AttendanceSession)
            .where(AttendanceSession.course_id == course_id)
            .order_by(AttendanceSession.created_at.asc())
        )
    ).all()
    course_students = await _get_course_students(db, course_id)

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = 'Attendance'
    header = ['Student Name', 'Email'] + [f"{s.session_date} ({s.title})" for s in sessions] + ['Present', 'Total', 'Percentage']
    ws.append(header)

    for st in course_students:
        present_total = 0
        row_cells = [st.full_name, st.email]
        for s in sessions:
            rec = await db.scalar(
                select(AttendanceRecord).where(
                    AttendanceRecord.session_id == s.id,
                    AttendanceRecord.student_id == st.id,
                )
            )
            is_p = rec is not None and rec.status == 'present'
            if is_p:
                present_total += 1
            row_cells.append('P' if is_p else 'A')
        total_s = len(sessions)
        pct = f"{round((present_total / total_s) * 100, 1)}%" if total_s else '0%'
        row_cells.extend([present_total, total_s, pct])
        ws.append(row_cells)

    buf = BytesIO()
    wb.save(buf)
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        headers={'Content-Disposition': f'attachment; filename="{course.code}-attendance.xlsx"'},
    )


@router.get('/my-summary')
async def student_attendance_summary(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    enrolled_courses = (
        await db.scalars(
            select(Course)
            .join(CourseEnrollment, CourseEnrollment.course_id == Course.id)
            .where(CourseEnrollment.user_id == current_user.id)
            .order_by(Course.id)
        )
    ).all()
    courses_by_id = {c.id: c for c in enrolled_courses}
    if current_user.batch_id is not None:
        batch_courses = (
            await db.scalars(
                select(Course).where(Course.batch_id == current_user.batch_id).order_by(Course.id)
            )
        ).all()
        for c in batch_courses:
            courses_by_id.setdefault(c.id, c)
    courses = sorted(courses_by_id.values(), key=lambda c: c.id)

    summary = []
    for c in courses:
        sessions = (
            await db.scalars(
                select(AttendanceSession)
                .where(AttendanceSession.course_id == c.id)
                .order_by(AttendanceSession.created_at.desc())
            )
        ).all()
        present_count = 0
        active_session = None
        for s in sessions:
            rec = await db.scalar(
                select(AttendanceRecord).where(
                    AttendanceRecord.session_id == s.id,
                    AttendanceRecord.student_id == current_user.id,
                )
            )
            already_present = rec is not None and rec.status == 'present'
            if already_present:
                present_count += 1
            if active_session is None and _session_is_live(s):
                active_session = {
                    'id': s.id,
                    'title': s.title,
                    'expires_at': s.expires_at.isoformat() if s.expires_at else None,
                    'already_marked': already_present,
                }
        total = len(sessions)
        pct = round((present_count / total) * 100) if total else 0
        summary.append({
            'course_id': c.id,
            'course_code': c.code,
            'course_title': c.title,
            'present_count': present_count,
            'total_sessions': total,
            'percentage': pct,
            'active_session': active_session,
        })
    return summary


@router.post('/mark')
async def student_mark_attendance(
    payload: StudentMarkIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = await db.get(AttendanceSession, payload.session_id)
    if not session:
        raise HTTPException(status_code=404, detail='Attendance session not found')
    if not _session_is_live(session):
        raise HTTPException(status_code=400, detail='This attendance session has closed or expired')

    course = await db.get(Course, session.course_id)
    enrolled = await db.scalar(
        select(CourseEnrollment).where(
            CourseEnrollment.course_id == session.course_id,
            CourseEnrollment.user_id == current_user.id,
        )
    )
    in_course_batch = bool(course and course.batch_id is not None and current_user.batch_id == course.batch_id)
    if not enrolled and not in_course_batch:
        raise HTTPException(status_code=403, detail='You are not enrolled in this course')

    submitted = payload.code.strip()
    valid_now = compute_rotating_code(session.secret_seed, 0)
    valid_prev = compute_rotating_code(session.secret_seed, -1)
    if submitted not in (valid_now, valid_prev):
        raise HTTPException(
            status_code=400,
            detail='Invalid or expired attendance code. Please enter the current 6-digit code on screen.',
        )

    device_hash = ''
    if payload.device_id.strip():
        device_hash = hashlib.sha256(payload.device_id.strip().encode('utf-8')).hexdigest()
        other_device = await db.scalar(
            select(AttendanceRecord).where(
                AttendanceRecord.session_id == session.id,
                AttendanceRecord.device_hash == device_hash,
                AttendanceRecord.student_id != current_user.id,
            )
        )
        if other_device:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail='Proxy blocked: this device has already been used for another student in this session.',
            )

    existing = await db.scalar(
        select(AttendanceRecord).where(
            AttendanceRecord.session_id == session.id,
            AttendanceRecord.student_id == current_user.id,
        )
    )
    if existing:
        existing.status = 'present'
        existing.marked_by = 'self'
        if device_hash:
            existing.device_hash = device_hash
    else:
        db.add(
            AttendanceRecord(
                session_id=session.id,
                student_id=current_user.id,
                status='present',
                marked_by='self',
                device_hash=device_hash,
            )
        )
    await db.commit()
    return {'marked': True, 'session_id': session.id, 'status': 'present'}
