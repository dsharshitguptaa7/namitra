from datetime import datetime
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class Presentation(Base):
    __tablename__ = 'presentations'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    author_id: Mapped[int | None] = mapped_column(ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    student_name: Mapped[str] = mapped_column(String(150))
    batch_label: Mapped[str] = mapped_column(String(60))
    subject: Mapped[str] = mapped_column(String(150))
    category: Mapped[str] = mapped_column(String(60), default='Research')  # Research | Project | PPT Showcase
    title: Mapped[str] = mapped_column(String(260))
    abstract: Mapped[str] = mapped_column(Text, default='')
    file_url: Mapped[str] = mapped_column(String(500), default='')
    video_url: Mapped[str] = mapped_column(String(500), default='')
    is_best_pick: Mapped[bool] = mapped_column(Boolean, default=False)
    consent_public: Mapped[bool] = mapped_column(Boolean, default=True)
    status: Mapped[str] = mapped_column(String(30), default='pending')  # pending | approved | rejected
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Testimonial(Base):
    __tablename__ = 'testimonials'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    author_id: Mapped[int | None] = mapped_column(ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    name: Mapped[str] = mapped_column(String(150))
    batch_label: Mapped[str] = mapped_column(String(60))
    role_label: Mapped[str] = mapped_column(String(150), default='')
    course_name: Mapped[str] = mapped_column(String(180), default='')
    quote: Mapped[str] = mapped_column(Text)
    testimonial_type: Mapped[str] = mapped_column(String(30), default='Written')  # Written | Video
    video_url: Mapped[str] = mapped_column(String(500), default='')
    consent_public: Mapped[bool] = mapped_column(Boolean, default=True)
    status: Mapped[str] = mapped_column(String(30), default='pending')  # pending | approved | rejected
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class ForumThread(Base):
    __tablename__ = 'forum_threads'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    author_id: Mapped[int] = mapped_column(ForeignKey('users.id', ondelete='CASCADE'))
    batch_label: Mapped[str] = mapped_column(String(60), default='All Batches')
    topic: Mapped[str] = mapped_column(String(100), default='Peer Learning')
    title: Mapped[str] = mapped_column(String(240))
    body: Mapped[str] = mapped_column(Text)
    is_pinned: Mapped[bool] = mapped_column(Boolean, default=False)
    status: Mapped[str] = mapped_column(String(30), default='approved')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    replies: Mapped[list['ForumReply']] = relationship(back_populates='thread', cascade='all, delete-orphan')


class ForumReply(Base):
    __tablename__ = 'forum_replies'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    thread_id: Mapped[int] = mapped_column(ForeignKey('forum_threads.id', ondelete='CASCADE'))
    author_id: Mapped[int] = mapped_column(ForeignKey('users.id', ondelete='CASCADE'))
    body: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    thread: Mapped[ForumThread] = relationship(back_populates='replies')


class MentorshipRequest(Base):
    __tablename__ = 'mentorship_requests'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    student_id: Mapped[int] = mapped_column(ForeignKey('users.id', ondelete='CASCADE'))
    mentor_id: Mapped[int] = mapped_column(ForeignKey('users.id', ondelete='CASCADE'))
    topic: Mapped[str] = mapped_column(String(160))
    message: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(30), default='pending')  # pending | accepted | declined
    mentor_note: Mapped[str] = mapped_column(Text, default='')
    session_time: Mapped[str] = mapped_column(String(120), default='')
    meeting_link: Mapped[str] = mapped_column(String(500), default='')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class AlumniPost(Base):
    __tablename__ = 'alumni_posts'

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    author_id: Mapped[int] = mapped_column(ForeignKey('users.id', ondelete='CASCADE'))
    author_name: Mapped[str] = mapped_column(String(150))
    author_headline: Mapped[str] = mapped_column(String(220), default='')
    batch_label: Mapped[str] = mapped_column(String(60), default='')
    post_type: Mapped[str] = mapped_column(String(40), default='Update')  # Update | Opportunity | Internship | PhD | Achievement
    title: Mapped[str] = mapped_column(String(240))
    content: Mapped[str] = mapped_column(Text)
    image_url: Mapped[str] = mapped_column(String(500), default='')
    external_link: Mapped[str] = mapped_column(String(500), default='')
    liked_by: Mapped[list[int]] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
