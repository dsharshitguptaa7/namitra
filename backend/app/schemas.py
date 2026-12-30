from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr


class ORMBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# --- Auth & Invites ---
class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserOut(ORMBase):
    id: int
    email: str
    full_name: str
    role: str
    batch_id: int | None = None
    avatar_url: str
    bio: str
    interests: list[str]
    consent_public: bool


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = 'bearer'
    user: UserOut


class InviteCreate(BaseModel):
    email: EmailStr
    full_name: str = ''
    role: str = 'student'  # student | alumni
    batch_id: int | None = None


class InviteOut(ORMBase):
    id: int
    email: str
    full_name: str
    role: str
    batch_id: int | None = None
    token: str
    expires_at: datetime
    accepted_at: datetime | None = None


class AcceptInviteRequest(BaseModel):
    token: str
    full_name: str
    password: str
    bio: str = ''
    consent_public: bool = False


# --- Faculty Profile & Impact ---
class FacultyProfileOut(ORMBase):
    id: int
    brand: str
    name: str
    title: str
    tagline: str
    hindi_motto: str
    subtitle: str
    short_bio: str
    philosophy: str
    portrait_url: str
    years_experience: str
    email: str = ''
    phone: str = ''
    institution: str = ''
    academic_ids: dict = {}
    qualifications: list[str]
    research_interests: list[str]
    achievements: list[str]
    cv_data: dict = {}


class FacultyProfileUpdate(BaseModel):
    brand: str | None = None
    name: str | None = None
    title: str | None = None
    tagline: str | None = None
    hindi_motto: str | None = None
    subtitle: str | None = None
    short_bio: str | None = None
    philosophy: str | None = None
    portrait_url: str | None = None
    years_experience: str | None = None
    email: str | None = None
    phone: str | None = None
    institution: str | None = None
    academic_ids: dict | None = None
    qualifications: list[str] | None = None
    research_interests: list[str] | None = None
    achievements: list[str] | None = None
    cv_data: dict | None = None


class ImpactMetricOut(ORMBase):
    id: int
    label: str
    value: str
    detail: str
    sort_order: int


class ImpactMetricIn(BaseModel):
    label: str
    value: str
    detail: str = ''
    sort_order: int = 0


# --- Batches ---
class BatchOut(ORMBase):
    id: int
    slug: str
    label: str
    program: str
    start_year: int
    end_year: int
    students_count: int
    highlight: str
    top_presentation: str
    alumni_sample: str
    is_featured: bool


class BatchIn(BaseModel):
    slug: str
    label: str
    program: str
    start_year: int
    end_year: int
    students_count: int = 0
    highlight: str = ''
    top_presentation: str = ''
    alumni_sample: str = ''
    is_featured: bool = True


# --- Courses & Classroom Resources ---
class ClassroomResourceOut(ORMBase):
    id: int
    course_id: int
    batch_label: str
    resource_type: str
    title: str
    description: str
    formula: str
    file_url: str
    video_url: str
    due_date: str = ''


class ClassroomResourceIn(BaseModel):
    course_id: int
    batch_label: str = ''
    resource_type: str = 'notes'
    title: str
    description: str = ''
    formula: str = ''
    file_url: str = ''
    video_url: str = ''
    due_date: str = ''


class CourseOut(ORMBase):
    id: int
    batch_id: int | None = None
    code: str
    title: str
    level: str
    semester: str
    description: str
    objectives: list[str]
    outcomes: list[str]
    syllabus_modules: list[dict]
    is_featured: bool
    resources: list[ClassroomResourceOut] = []


class CourseIn(BaseModel):
    batch_id: int | None = None
    code: str
    title: str
    level: str = 'M.Sc. Mathematics & Cryptography'
    semester: str = ''
    description: str = ''
    objectives: list[str] = []
    outcomes: list[str] = []
    syllabus_modules: list[dict] = []
    is_featured: bool = True


# --- Lectures, Publications, Initiatives ---
class LectureOut(ORMBase):
    id: int
    series_type: str
    title: str
    speaker: str
    affiliation: str
    event_date: str
    status: str
    summary: str
    video_url: str
    slides_url: str


class LectureIn(BaseModel):
    series_type: str
    title: str
    speaker: str
    affiliation: str = ''
    event_date: str = ''
    status: str = 'Upcoming'
    summary: str = ''
    video_url: str = ''
    slides_url: str = ''


class PublicationOut(ORMBase):
    id: int
    pub_type: str
    title: str
    authors: str
    venue: str
    year: int
    doi_url: str
    formula: str
    abstract: str


class PublicationIn(BaseModel):
    pub_type: str
    title: str
    authors: str
    venue: str = ''
    year: int = 2026
    doi_url: str = ''
    formula: str = ''
    abstract: str = ''


class InitiativeOut(ORMBase):
    id: int
    title: str
    category: str
    period: str
    description: str
    outcome: str
    media_url: str


class InitiativeIn(BaseModel):
    title: str
    category: str = 'Workshop & Collaboration'
    period: str = ''
    description: str = ''
    outcome: str = ''
    media_url: str = ''


# --- Presentations, Alumni, Testimonials ---
class PresentationOut(ORMBase):
    id: int
    student_name: str
    batch_label: str
    subject: str
    category: str
    title: str
    abstract: str
    file_url: str
    video_url: str
    is_best_pick: bool
    consent_public: bool
    status: str


class PresentationIn(BaseModel):
    student_name: str = ''
    batch_label: str
    subject: str
    category: str = 'Research'
    title: str
    abstract: str = ''
    file_url: str = ''
    video_url: str = ''
    consent_public: bool = True


class PresentationModerate(BaseModel):
    status: str | None = None
    is_best_pick: bool | None = None


class AlumniOut(ORMBase):
    id: int
    user_id: int | None = None
    name: str
    batch_label: str
    designation: str
    organization: str
    industry: str
    location: str
    higher_education: str
    story: str
    available_for_mentorship: bool
    mentorship_topics: list[str]
    consent_public: bool
    status: str


class AlumniUpdateIn(BaseModel):
    batch_label: str = ''
    designation: str
    organization: str
    industry: str = ''
    location: str = ''
    higher_education: str = ''
    story: str = ''
    available_for_mentorship: bool = True
    mentorship_topics: list[str] = []
    consent_public: bool = True


class TestimonialOut(ORMBase):
    id: int
    name: str
    batch_label: str
    role_label: str
    course_name: str
    quote: str
    testimonial_type: str
    video_url: str
    consent_public: bool
    status: str


class TestimonialIn(BaseModel):
    batch_label: str
    role_label: str = ''
    course_name: str = ''
    quote: str
    testimonial_type: str = 'Written'
    video_url: str = ''
    consent_public: bool = True


class ModerationDecision(BaseModel):
    status: str  # approved | rejected
