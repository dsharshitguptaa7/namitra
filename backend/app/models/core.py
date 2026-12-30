from datetime import datetime
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class FacultyProfile(Base):
    __tablename__ = 'faculty_profile'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    brand: Mapped[str] = mapped_column(String(80), default='NAMITRA')
    name: Mapped[str] = mapped_column(String(150))
    title: Mapped[str] = mapped_column(String(200))
    tagline: Mapped[str] = mapped_column(String(300))
    hindi_motto: Mapped[str] = mapped_column(Text, default='')
    subtitle: Mapped[str] = mapped_column(Text, default='')
    short_bio: Mapped[str] = mapped_column(Text, default='')
    philosophy: Mapped[str] = mapped_column(Text, default='')
    portrait_url: Mapped[str] = mapped_column(String(500), default='')
    years_experience: Mapped[str] = mapped_column(String(40), default='14+ yrs')
    email: Mapped[str] = mapped_column(String(200), default='')
    phone: Mapped[str] = mapped_column(String(60), default='')
    institution: Mapped[str] = mapped_column(String(250), default='')
    academic_ids: Mapped[dict] = mapped_column(JSON, default=dict)
    qualifications: Mapped[list[str]] = mapped_column(JSON, default=list)
    research_interests: Mapped[list[str]] = mapped_column(JSON, default=list)
    achievements: Mapped[list[str]] = mapped_column(JSON, default=list)
    cv_data: Mapped[dict] = mapped_column(JSON, default=dict)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class ImpactMetric(Base):
    __tablename__ = 'impact_metrics'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    label: Mapped[str] = mapped_column(String(120))
    value: Mapped[str] = mapped_column(String(40))
    detail: Mapped[str] = mapped_column(String(200), default='')
    sort_order: Mapped[int] = mapped_column(Integer, default=0)


class Batch(Base):
    __tablename__ = 'batches'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    slug: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    label: Mapped[str] = mapped_column(String(80))
    program: Mapped[str] = mapped_column(String(180))
    start_year: Mapped[int] = mapped_column(Integer)
    end_year: Mapped[int] = mapped_column(Integer)
    students_count: Mapped[int] = mapped_column(Integer, default=0)
    highlight: Mapped[str] = mapped_column(Text, default='')
    top_presentation: Mapped[str] = mapped_column(String(300), default='')
    alumni_sample: Mapped[str] = mapped_column(String(300), default='')
    is_featured: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    users: Mapped[list['User']] = relationship(back_populates='batch')


class User(Base):
    __tablename__ = 'users'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    full_name: Mapped[str] = mapped_column(String(150))
    role: Mapped[str] = mapped_column(String(30), default='student')  # admin | student | alumni
    batch_id: Mapped[int | None] = mapped_column(ForeignKey('batches.id', ondelete='SET NULL'), nullable=True)
    avatar_url: Mapped[str] = mapped_column(String(500), default='')
    bio: Mapped[str] = mapped_column(Text, default='')
    interests: Mapped[list[str]] = mapped_column(JSON, default=list)
    consent_public: Mapped[bool] = mapped_column(Boolean, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    batch: Mapped[Batch | None] = relationship(back_populates='users')
    alumni_profile: Mapped['AlumniProfile | None'] = relationship(back_populates='user', uselist=False)


class Invite(Base):
    __tablename__ = 'invites'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(255), index=True)
    full_name: Mapped[str] = mapped_column(String(150), default='')
    role: Mapped[str] = mapped_column(String(30), default='student')  # student | alumni
    batch_id: Mapped[int | None] = mapped_column(ForeignKey('batches.id', ondelete='SET NULL'), nullable=True)
    token: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    accepted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class AlumniProfile(Base):
    __tablename__ = 'alumni_profiles'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey('users.id', ondelete='SET NULL'), nullable=True, unique=True)
    name: Mapped[str] = mapped_column(String(150))
    batch_label: Mapped[str] = mapped_column(String(60), default='')
    designation: Mapped[str] = mapped_column(String(180))
    organization: Mapped[str] = mapped_column(String(180))
    industry: Mapped[str] = mapped_column(String(120), default='')
    location: Mapped[str] = mapped_column(String(120), default='')
    higher_education: Mapped[str] = mapped_column(String(200), default='')
    story: Mapped[str] = mapped_column(Text, default='')
    available_for_mentorship: Mapped[bool] = mapped_column(Boolean, default=True)
    mentorship_topics: Mapped[list[str]] = mapped_column(JSON, default=list)
    consent_public: Mapped[bool] = mapped_column(Boolean, default=True)
    status: Mapped[str] = mapped_column(String(30), default='approved')  # pending | approved | rejected
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    user: Mapped[User | None] = relationship(back_populates='alumni_profile')
