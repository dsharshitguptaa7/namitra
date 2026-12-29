from datetime import datetime
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class Course(Base):
    __tablename__ = 'courses'
    __table_args__ = (UniqueConstraint('batch_id', 'code', name='uq_batch_course_code'),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    batch_id: Mapped[int | None] = mapped_column(
        ForeignKey('batches.id', ondelete='SET NULL'), nullable=True, index=True
    )
    code: Mapped[str] = mapped_column(String(40))
    title: Mapped[str] = mapped_column(String(200))
    level: Mapped[str] = mapped_column(String(80), default='M.Sc. Mathematics & Cryptography')
    semester: Mapped[str] = mapped_column(String(60), default='')
    description: Mapped[str] = mapped_column(Text, default='')
    objectives: Mapped[list[str]] = mapped_column(JSON, default=list)
    outcomes: Mapped[list[str]] = mapped_column(JSON, default=list)
    syllabus_modules: Mapped[list[dict]] = mapped_column(JSON, default=list)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    resources: Mapped[list['ClassroomResource']] = relationship(back_populates='course', cascade='all, delete-orphan')


class ClassroomResource(Base):
    __tablename__ = 'classroom_resources'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    course_id: Mapped[int] = mapped_column(ForeignKey('courses.id', ondelete='CASCADE'))
    batch_label: Mapped[str] = mapped_column(String(60), default='')
    resource_type: Mapped[str] = mapped_column(String(40))  # notes | recorded_lecture | activity | assignment
    title: Mapped[str] = mapped_column(String(220))
    description: Mapped[str] = mapped_column(Text, default='')
    formula: Mapped[str] = mapped_column(Text, default='')
    file_url: Mapped[str] = mapped_column(String(500), default='')
    video_url: Mapped[str] = mapped_column(String(500), default='')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    course: Mapped[Course] = relationship(back_populates='resources')


class LectureSeries(Base):
    __tablename__ = 'lecture_series'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    series_type: Mapped[str] = mapped_column(String(60))  # Faculty Lecture Series | Student Lecture Series
    title: Mapped[str] = mapped_column(String(240))
    speaker: Mapped[str] = mapped_column(String(160))
    affiliation: Mapped[str] = mapped_column(String(200), default='')
    event_date: Mapped[str] = mapped_column(String(100), default='')
    status: Mapped[str] = mapped_column(String(30), default='Upcoming')  # Upcoming | Recorded
    summary: Mapped[str] = mapped_column(Text, default='')
    video_url: Mapped[str] = mapped_column(String(500), default='')
    slides_url: Mapped[str] = mapped_column(String(500), default='')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Publication(Base):
    __tablename__ = 'publications'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    pub_type: Mapped[str] = mapped_column(String(60))  # Journal Paper | Book Chapter | Conference | Funded Project | Research Scholar
    title: Mapped[str] = mapped_column(String(300))
    authors: Mapped[str] = mapped_column(String(300))
    venue: Mapped[str] = mapped_column(String(240), default='')
    year: Mapped[int] = mapped_column(Integer, default=2025)
    doi_url: Mapped[str] = mapped_column(String(500), default='')
    formula: Mapped[str] = mapped_column(Text, default='')
    abstract: Mapped[str] = mapped_column(Text, default='')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Initiative(Base):
    __tablename__ = 'initiatives'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(240))
    category: Mapped[str] = mapped_column(String(120), default='Workshop & Collaboration')
    period: Mapped[str] = mapped_column(String(80), default='')
    description: Mapped[str] = mapped_column(Text, default='')
    outcome: Mapped[str] = mapped_column(Text, default='')
    media_url: Mapped[str] = mapped_column(String(500), default='')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class CourseEnrollment(Base):
    __tablename__ = 'course_enrollments'
    __table_args__ = (UniqueConstraint('course_id', 'user_id', name='uq_course_user'),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    course_id: Mapped[int] = mapped_column(ForeignKey('courses.id', ondelete='CASCADE'))
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id', ondelete='CASCADE'))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
