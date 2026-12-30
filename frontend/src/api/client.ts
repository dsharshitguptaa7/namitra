export const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '');

export interface CvData {
  at_a_glance?: { label: string; value: string; detail: string }[];
  key_roles?: string[];
  keywords?: string[];
  skills?: { mathematics?: string[]; computer_science?: string[] };
  education?: {
    degree: string;
    specialisation: string;
    institution: string;
    year: string;
    thesis?: string;
    supervisor?: string;
    outcome?: string;
  }[];
  qualifying_exams?: { exam: string; subject: string; body: string; year: string; result: string }[];
  experience?: { position: string; department: string; institution: string; period: string }[];
  admin_roles?: { role: string; institution: string; period: string }[];
  research_projects?: {
    title: string;
    role: string;
    agency: string;
    amount: string;
    period: string;
    status: string;
    summary: string;
  }[];
  phd_scholars?: { name: string; reg_no: string; orcid: string; thesis: string; status: string }[];
  patents?: { title: string; authors: string; app_no: string; status: string; date: string }[];
  events_organised?: { role: string; event: string; venue: string; dates: string }[];
  invited_talks?: { title: string; venue: string; dates: string }[];
  econtent?: { title: string; venue: string; year: string }[];
  moocs?: { course: string; platform: string; duration: string; period: string }[];
  memberships?: { society: string; type: string; member_no: string; validity: string }[];
}

export interface FacultyProfile {
  id: number;
  brand: string;
  name: string;
  title: string;
  tagline: string;
  hindi_motto: string;
  subtitle: string;
  short_bio: string;
  philosophy: string;
  portrait_url: string;
  years_experience: string;
  email?: string;
  phone?: string;
  institution?: string;
  academic_ids?: Record<string, string>;
  qualifications: string[];
  research_interests: string[];
  achievements: string[];
  cv_data?: CvData;
}

export interface ImpactMetric {
  id: number;
  label: string;
  value: string;
  detail: string;
  sort_order: number;
}

export interface Batch {
  id: number;
  slug: string;
  label: string;
  program: string;
  start_year: number;
  end_year: number;
  students_count: number;
  highlight: string;
  top_presentation: string;
  alumni_sample: string;
  is_featured: boolean;
}

export interface ClassroomResource {
  id: number;
  course_id: number;
  batch_label: string;
  resource_type: string;
  title: string;
  description: string;
  formula: string;
  file_url: string;
  video_url: string;
  due_date?: string;
}

export interface Course {
  id: number;
  batch_id?: number | null;
  code: string;
  title: string;
  level: string;
  semester: string;
  description: string;
  objectives: string[];
  outcomes: string[];
  syllabus_modules: { module: string; topic: string }[];
  is_featured: boolean;
  resources: ClassroomResource[];
}

export interface Lecture {
  id: number;
  series_type: string;
  title: string;
  speaker: string;
  affiliation: string;
  event_date: string;
  status: string;
  summary: string;
  video_url: string;
  slides_url: string;
}

export interface Publication {
  id: number;
  pub_type: string;
  title: string;
  authors: string;
  venue: string;
  year: number;
  doi_url: string;
  formula: string;
  abstract: string;
}

export interface Initiative {
  id: number;
  title: string;
  category: string;
  period: string;
  description: string;
  outcome: string;
  media_url: string;
}

export interface Presentation {
  id: number;
  student_name: string;
  batch_label: string;
  subject: string;
  category: string;
  title: string;
  abstract: string;
  file_url: string;
  video_url: string;
  is_best_pick: boolean;
  consent_public: boolean;
  status: string;
}

export interface AlumniProfile {
  id: number;
  user_id?: number | null;
  name: string;
  batch_label: string;
  designation: string;
  organization: string;
  industry: string;
  location: string;
  higher_education: string;
  story: string;
  available_for_mentorship: boolean;
  mentorship_topics: string[];
  consent_public: boolean;
  status: string;
}

export interface Testimonial {
  id: number;
  name: string;
  batch_label: string;
  role_label: string;
  course_name: string;
  quote: string;
  testimonial_type: string;
  video_url: string;
  consent_public: boolean;
  status: string;
}

export interface OverviewResponse {
  profile: FacultyProfile | null;
  impact_metrics: ImpactMetric[];
  batches: Batch[];
  presentations: Presentation[];
  lectures: Lecture[];
  alumni: AlumniProfile[];
  testimonials: Testimonial[];
  initiatives: Initiative[];
}

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: 'admin' | 'student' | 'alumni';
  batch_id: number | null;
  avatar_url: string;
  bio: string;
  interests: string[];
  consent_public: boolean;
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('namitra_token');
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'API request failed');
  }
  return res.json() as Promise<T>;
}
