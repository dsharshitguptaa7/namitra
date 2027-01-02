import {
  Award,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  ClipboardCheck,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Mail,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  API_BASE,
  apiRequest,
  type AlumniProfile,
  type Batch,
  type Course,
  type FacultyProfile,
  type ImpactMetric,
  type Lecture,
  type Presentation,
  type Publication,
  type Testimonial,
  type User,
} from '../../api/client';
import { CloudinaryUpload } from '../../components/CloudinaryUpload';
import { CipherWheel, CryptoLoader } from '../../components/CryptoLoader';
import { DashboardLayout, type DashboardNavItem } from '../../components/DashboardLayout';
import { FacultyAttendancePanel } from '../../components/dashboard/FacultyAttendancePanel';
import { useAuth } from '../../context/AuthContext';

interface InviteRecord {
  id: number;
  email: string;
  full_name: string;
  role: string;
  token: string;
  accepted_at: string | null;
}

interface AdminSubmissionRecord {
  id: number;
  resource_id: number;
  assignment_title: string;
  course_id: number;
  course_code: string;
  student_id: number;
  student_name: string;
  student_email: string;
  file_url: string;
  notes: string;
  status: string;
  grade: string;
  feedback: string;
  submitted_at: string | null;
}

interface AdminAnnouncementRecord {
  id: number;
  course_id: number;
  course_code: string;
  course_title: string;
  title: string;
  body: string;
  is_pinned: boolean;
  created_at: string | null;
}

export function FacultyAdminDashboard({ user, onLogout }: { user: User; onLogout: () => void }) {
  const { setSession } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [statusMsg, setStatusMsg] = useState('');
  const [busyLabel, setBusyLabel] = useState<string | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);

  // Core state
  const [profile, setProfile] = useState<FacultyProfile | null>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [metrics, setMetrics] = useState<ImpactMetric[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [lecturesList, setLecturesList] = useState<Lecture[]>([]);
  const [publicationsList, setPublicationsList] = useState<Publication[]>([]);
  const [presentations, setPresentations] = useState<Presentation[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [alumniQueue, setAlumniQueue] = useState<AlumniProfile[]>([]);
  const [invites, setInvites] = useState<InviteRecord[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [enrollments, setEnrollments] = useState<{ id: number; course_id: number; user_id: number }[]>([]);
  const [submissions, setSubmissions] = useState<AdminSubmissionRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AdminAnnouncementRecord[]>([]);

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 4000);
  };

  const loadAll = async () => {
    const [overview, coursesRes, lecturesRes, pubsRes, mod, invList, uList, enrollList, subList, annList] = await Promise.all([
      apiRequest<{ profile: FacultyProfile; batches: Batch[]; impact_metrics: ImpactMetric[] }>('/api/public/overview'),
      apiRequest<Course[]>('/api/public/courses'),
      apiRequest<Lecture[]>('/api/public/lectures'),
      apiRequest<Publication[]>('/api/public/publications'),
      apiRequest<{ presentations: Presentation[]; testimonials: Testimonial[]; alumni: AlumniProfile[] }>('/api/admin/moderation'),
      apiRequest<InviteRecord[]>('/api/admin/invites'),
      apiRequest<User[]>('/api/admin/users'),
      apiRequest<{ id: number; course_id: number; user_id: number }[]>('/api/admin/enrollments'),
      apiRequest<AdminSubmissionRecord[]>('/api/admin/submissions').catch(() => []),
      apiRequest<AdminAnnouncementRecord[]>('/api/admin/announcements').catch(() => []),
    ]);
    setProfile(overview.profile);
    setBatches(overview.batches);
    setMetrics(overview.impact_metrics);
    setCourses(coursesRes);
    setLecturesList(lecturesRes);
    setPublicationsList(pubsRes);
    setPresentations(mod.presentations);
    setTestimonials(mod.testimonials);
    setAlumniQueue(mod.alumni);
    setInvites(invList);
    setUsersList(uList);
    setEnrollments(enrollList);
    setSubmissions(subList);
    setAnnouncements(annList);
  };

  useEffect(() => {
    loadAll()
      .catch(console.error)
      .finally(() => setInitialLoading(false));
  }, []);

  const pendingCount =
    presentations.filter((p) => p.status === 'pending').length +
    testimonials.filter((t) => t.status === 'pending').length +
    alumniQueue.filter((a) => a.status === 'pending').length;

  const getBatchStudentCount = (b: Batch) => {
    const live = usersList.filter((u) => u.batch_id === b.id && u.role === 'student').length;
    return Math.max(b.students_count || 0, live);
  };

  const navItems: DashboardNavItem[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'profile', label: 'Profile & CV', icon: Sparkles },
    { key: 'batch_directory', label: 'Batches & Courses', icon: FolderKanban },
    { key: 'batches', label: 'Batches & Impact', icon: GraduationCap },
    { key: 'academics', label: 'Academics CMS', icon: BookOpen },
    { key: 'attendance', label: 'Smart Attendance', icon: CalendarCheck2 },
    { key: 'moderation', label: 'Moderation Queue', icon: ClipboardCheck, badge: pendingCount },
    { key: 'members', label: 'Members & Promotion', icon: Users },
    { key: 'invites', label: 'Member Invites', icon: Mail },
  ];

  return (
    <DashboardLayout
      user={user}
      roleTitle="Faculty Admin"
      navItems={navItems}
      activeKey={activeTab}
      onSelect={setActiveTab}
      onLogout={onLogout}
    >
      {busyLabel && <CryptoLoader variant="overlay" label={busyLabel} />}
      {initialLoading && (
        <CryptoLoader
          variant="card"
          label="Decrypting Command Center..."
          sublabel="Academic Workspace • Batches, Courses & Moderation"
        />
      )}
      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Hero Command Banner */}
          <div className="relative overflow-hidden rounded-2xl border border-[#14213D]/15 bg-[#14213D] bg-gradient-to-r from-[#14213D] via-[#1B2C4E] to-[#0E1930] p-6 sm:p-8 text-[#FAF7F2] shadow-lg">
            <div className="bg-lattice pointer-events-none absolute inset-0 opacity-35" />
            <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <CipherWheel size={42} />
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C59B27]/40 bg-[#C59B27]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#DFC06B]">
                    <Sparkles className="h-3 w-3" /> Academic Universe Control
                  </div>
                </div>
                <h1 className="font-editorial text-3xl font-bold text-white sm:text-4xl">
                  Welcome back, {profile?.name ?? user.full_name}
                </h1>
                <p className="max-w-xl text-sm text-slate-300">
                  Everything showcased across NAMITRA—your CV, batches, courses, lecture series, research, and community—updates live from here.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="shrink-0 rounded-xl bg-[#C59B27] px-5 py-2.5 text-xs font-bold text-[#0C1528] shadow-md transition-all hover:bg-[#DFC06B]"
              >
                Edit Profile & CV →
              </button>
            </div>
          </div>

          {/* KPI Stat Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon={ClipboardCheck}
              label="Pending Moderation"
              value={pendingCount}
              hint="Presentations, feedback & alumni"
              onClick={() => setActiveTab('moderation')}
            />
            <StatCard
              icon={GraduationCap}
              label="Teaching Batches"
              value={batches.length}
              hint="Interactive timeline cohorts"
              onClick={() => setActiveTab('batches')}
            />
            <StatCard
              icon={BookOpen}
              label="Active Courses"
              value={courses.length}
              hint="Syllabi & classroom hubs"
              onClick={() => setActiveTab('academics')}
            />
            <StatCard
              icon={Mail}
              label="Invites Issued"
              value={invites.length}
              hint="Member onboarding tracker"
              onClick={() => setActiveTab('invites')}
            />
          </div>

          {/* Quick Actions + Cohort Progress + Recent Invites */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Quick Actions</h2>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8A6A16]">
                  1-Click Workflows
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <QuickActionTile
                  icon={Sparkles}
                  title="Edit Profile & Portrait"
                  desc="Update bio, photo & CV"
                  onClick={() => setActiveTab('profile')}
                />
                <QuickActionTile
                  icon={BookOpen}
                  title="Publish Course / Lecture"
                  desc="Add notes, KaTeX & sessions"
                  onClick={() => setActiveTab('academics')}
                />
                <QuickActionTile
                  icon={Mail}
                  title="Send Student / Alumni Invite"
                  desc="Direct email onboarding"
                  onClick={() => setActiveTab('invites')}
                />
                <QuickActionTile
                  icon={Users}
                  title="Promote Students → Alumni"
                  desc="Graduate members or batches"
                  onClick={() => setActiveTab('members')}
                />
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Recent Invites</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('invites')}
                  className="text-xs font-semibold text-[#8A6A16] hover:underline"
                >
                  View All →
                </button>
              </div>
              {invites.length === 0 ? (
                <p className="text-xs text-[#64748B]">No invites sent yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {invites.slice(0, 4).map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between rounded-xl border border-[#14213D]/8 bg-[#FAF7F2] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[#14213D]">{inv.full_name || inv.email}</div>
                        <div className="text-[11px] text-[#64748B] capitalize">{inv.role}</div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          inv.accepted_at ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {inv.accepted_at ? 'Accepted' : 'Pending'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Cohort Snapshot */}
          <div className="rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Batch Cohort Snapshot</h2>
              <button
                type="button"
                onClick={() => setActiveTab('batch_directory')}
                className="text-xs font-semibold text-[#8A6A16] hover:underline"
              >
                Open Batches & Courses →
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {batches.map((b) => {
                const count = getBatchStudentCount(b);
                return (
                  <div key={b.id} className="rounded-xl border border-[#14213D]/8 bg-[#FAF7F2] p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-[#14213D]">
                      <span>{b.label}{b.program ? ` • ${b.program}` : ''}</span>
                      <span className="text-[#8A6A16]">{count} students</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#14213D]/10">
                      <div
                        className="h-full rounded-full bg-[#14213D]"
                        style={{ width: `${Math.min(100, (count / 75) * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'profile' && profile && (
        <div className="space-y-6">
          <ProfileEditorPanel
            profile={profile}
            onChange={setProfile}
            onBusy={setBusyLabel}
            onSaved={(updated) => {
              setProfile(updated);
              notify('Faculty Profile & CV saved successfully!');
            }}
          />
          <AccountCredentialsCard
            currentEmail={user.email}
            onBusy={setBusyLabel}
            onUpdated={(token, updatedUser) => {
              setSession(token, updatedUser);
              notify(`Account credentials updated (${updatedUser.email})!`);
            }}
            onError={notify}
          />
        </div>
      )}

      {activeTab === 'batch_directory' && (
        <BatchDirectoryPanel
          batches={batches}
          users={usersList}
          courses={courses}
          onRefresh={loadAll}
          onNotify={notify}
          onBusy={setBusyLabel}
          onOpenAcademics={() => setActiveTab('academics')}
          onOpenAttendance={() => setActiveTab('attendance')}
        />
      )}

      {activeTab === 'batches' && (
        <BatchesAndImpactPanel
          batches={batches}
          users={usersList}
          metrics={metrics}
          onRefresh={loadAll}
          onNotify={notify}
          onBusy={setBusyLabel}
        />
      )}

      {activeTab === 'academics' && (
        <AcademicsCmsPanel
          batches={batches}
          courses={courses}
          lectures={lecturesList}
          publications={publicationsList}
          submissions={submissions}
          announcements={announcements}
          onRefresh={loadAll}
          onNotify={notify}
          onBusy={setBusyLabel}
        />
      )}

      {activeTab === 'attendance' && (
        <FacultyAttendancePanel
          courses={courses}
          batches={batches}
          onNotify={notify}
          onBusy={setBusyLabel}
        />
      )}

      {activeTab === 'moderation' && (
        <ModerationPanel
          presentations={presentations}
          testimonials={testimonials}
          alumni={alumniQueue}
          onRefresh={loadAll}
          onNotify={notify}
        />
      )}

      {activeTab === 'members' && (
        <MembersPromotionPanel
          users={usersList}
          batches={batches}
          courses={courses}
          enrollments={enrollments}
          onRefresh={loadAll}
          onNotify={notify}
          onBusy={setBusyLabel}
        />
      )}

      {activeTab === 'invites' && (
        <InvitesPanel invites={invites} batches={batches} onRefresh={loadAll} onNotify={notify} onBusy={setBusyLabel} />
      )}
    </DashboardLayout>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  onClick,
}: {
  icon: typeof BookOpen;
  label: string;
  value: number;
  hint: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group rounded-2xl border border-[#14213D]/12 border-t-2 border-t-[#C59B27] bg-white p-5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <div className="font-editorial text-3xl font-bold text-[#14213D]">{value}</div>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF7F2] text-[#8A6A16] transition-colors group-hover:bg-[#14213D] group-hover:text-[#DFC06B]">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-2 text-xs font-bold text-[#14213D]">{label}</div>
      <div className="text-[11px] text-[#64748B]">{hint}</div>
    </button>
  );
}

function QuickActionTile({
  icon: Icon,
  title,
  desc,
  onClick,
}: {
  icon: typeof BookOpen;
  title: string;
  desc: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-start gap-3 rounded-xl border border-[#14213D]/10 bg-[#FAF7F2] p-3.5 text-left transition-all hover:border-[#C59B27] hover:bg-white hover:shadow-xs"
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#14213D] text-[#DFC06B]">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <div className="text-xs font-bold text-[#14213D]">{title}</div>
        <div className="text-[11px] text-[#64748B]">{desc}</div>
      </div>
    </button>
  );
}

function ProfileEditorPanel({
  profile,
  onChange,
  onBusy,
  onSaved,
}: {
  profile: FacultyProfile;
  onChange: (p: FacultyProfile) => void;
  onBusy: (label: string | null) => void;
  onSaved: (p: FacultyProfile) => void;
}) {
  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    onBusy('Saving Faculty Profile & CV...');
    try {
      const updated = await apiRequest<FacultyProfile>('/api/admin/profile', {
        method: 'PUT',
        body: JSON.stringify(profile),
      });
      onSaved(updated);
    } finally {
      onBusy(null);
    }
  };

  return (
    <form onSubmit={handleSave} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-5">
      <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Edit Faculty Profile & CV</h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold mb-1">Display Name</label>
          <input
            value={profile.name}
            onChange={(e) => onChange({ ...profile, name: e.target.value })}
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Academic Title</label>
          <input
            value={profile.title}
            onChange={(e) => onChange({ ...profile, title: e.target.value })}
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Hero Tagline</label>
          <input
            value={profile.tagline}
            onChange={(e) => onChange({ ...profile, tagline: e.target.value })}
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Years of Experience</label>
          <input
            value={profile.years_experience}
            onChange={(e) => onChange({ ...profile, years_experience: e.target.value })}
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Institution / Affiliation</label>
          <input
            value={profile.institution ?? ''}
            onChange={(e) => onChange({ ...profile, institution: e.target.value })}
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Official Email</label>
          <input
            value={profile.email ?? ''}
            onChange={(e) => onChange({ ...profile, email: e.target.value })}
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Phone</label>
          <input
            value={profile.phone ?? ''}
            onChange={(e) => onChange({ ...profile, phone: e.target.value })}
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Academic Researcher IDs */}
      <div className="rounded-xl border border-[#14213D]/10 bg-[#FAF7F2] p-4 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-[#8A6A16]">
          Academic Researcher IDs
        </div>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { key: 'orcid', label: 'ORCID' },
            { key: 'scopus', label: 'Scopus ID' },
            { key: 'wos', label: 'WoS ID' },
            { key: 'google_scholar', label: 'Google Scholar' },
            { key: 'vidwan', label: 'Vidwan ID' },
          ].map((item) => (
            <div key={item.key}>
              <label className="block text-[11px] font-semibold text-[#14213D] mb-1">{item.label}</label>
              <input
                value={profile.academic_ids?.[item.key] ?? ''}
                onChange={(e) =>
                  onChange({
                    ...profile,
                    academic_ids: { ...(profile.academic_ids ?? {}), [item.key]: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-[#14213D]/20 bg-white px-2.5 py-1.5 font-mono text-xs"
              />
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold mb-1">Portrait Photo</label>
        <div className="flex flex-wrap items-center gap-4">
          <input
            value={profile.portrait_url}
            onChange={(e) => onChange({ ...profile, portrait_url: e.target.value })}
            placeholder="https://..."
            className="w-full sm:flex-1 sm:min-w-[220px] rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
          <CloudinaryUpload
            folder="portraits"
            resourceType="image"
            accept="image/*"
            maxSizeMb={5}
            label="Upload Portrait"
            onUploaded={(url) => onChange({ ...profile, portrait_url: url })}
          />
          {profile.portrait_url && (
            <img
              src={profile.portrait_url}
              alt="Portrait"
              className="h-10 w-10 rounded-full object-cover border border-[#C59B27]"
            />
          )}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold mb-1">Hindi / Sanskrit Motto</label>
        <input
          value={profile.hindi_motto}
          onChange={(e) => onChange({ ...profile, hindi_motto: e.target.value })}
          className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold mb-1">Short Bio</label>
          <textarea
            rows={3}
            value={profile.short_bio}
            onChange={(e) => onChange({ ...profile, short_bio: e.target.value })}
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Teaching Philosophy</label>
          <textarea
            rows={3}
            value={profile.philosophy}
            onChange={(e) => onChange({ ...profile, philosophy: e.target.value })}
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <label className="block text-xs font-semibold mb-1">Qualifications (1 per line)</label>
          <textarea
            rows={4}
            value={profile.qualifications.join('\n')}
            onChange={(e) =>
              onChange({ ...profile, qualifications: e.target.value.split('\n').filter(Boolean) })
            }
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Research Interests (1 per line)</label>
          <textarea
            rows={4}
            value={profile.research_interests.join('\n')}
            onChange={(e) =>
              onChange({ ...profile, research_interests: e.target.value.split('\n').filter(Boolean) })
            }
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Achievements (1 per line)</label>
          <textarea
            rows={4}
            value={profile.achievements.join('\n')}
            onChange={(e) =>
              onChange({ ...profile, achievements: e.target.value.split('\n').filter(Boolean) })
            }
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-xs"
          />
        </div>
      </div>

      <details className="rounded-xl border border-[#14213D]/12 bg-[#FAF7F2] p-4">
        <summary className="cursor-pointer text-xs font-bold uppercase tracking-wider text-[#8A6A16]">
          Structured CV Sections (Experience, Ph.D. Scholars, Projects, Patents, Memberships — JSON)
        </summary>
        <p className="mt-2 text-[11px] text-[#64748B]">
          Edit any structured CV section below; changes reflect immediately on the public Faculty Profile and Research pages.
        </p>
        <textarea
          rows={10}
          defaultValue={JSON.stringify(profile.cv_data ?? {}, null, 2)}
          onBlur={(e) => {
            try {
              const parsed = JSON.parse(e.target.value);
              onChange({ ...profile, cv_data: parsed });
            } catch {
              // Keep previous valid JSON if user is still typing
            }
          }}
          className="mt-2 w-full rounded-lg border border-[#14213D]/20 bg-white p-3 font-mono text-xs"
        />
      </details>

      <button
        type="submit"
        className="rounded-lg bg-[#14213D] px-6 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#0C1528]"
      >
        Save Profile &amp; CV
      </button>
    </form>
  );
}

function AccountCredentialsCard({
  currentEmail,
  onBusy,
  onUpdated,
  onError,
}: {
  currentEmail: string;
  onBusy: (label: string | null) => void;
  onUpdated: (token: string, user: User) => void;
  onError: (msg: string) => void;
}) {
  const [newEmail, setNewEmail] = useState(currentEmail);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      onBusy('Updating Account Credentials...');
      const res = await apiRequest<{ access_token: string; user: User }>('/api/auth/account', {
        method: 'PATCH',
        body: JSON.stringify({
          current_password: currentPassword,
          new_email: newEmail.trim() || null,
          new_password: newPassword.trim() || null,
        }),
      });
      setCurrentPassword('');
      setNewPassword('');
      onUpdated(res.access_token, res.user);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update credentials');
    } finally {
      onBusy(null);
    }
  };

  return (
    <form onSubmit={handleUpdate} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
      <div>
        <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Account Login Email &amp; Password</h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          Update the email address and password used to sign in to the Faculty Admin portal.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="block text-xs font-semibold mb-1">Login Email</label>
          <input
            type="email"
            required
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Current Password (Required)</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Verify current password"
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">New Password (Optional)</label>
          <input
            type="password"
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Leave blank to keep current"
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
        </div>
      </div>
      <button
        type="submit"
        className="rounded-lg bg-[#14213D] px-6 py-2.5 text-sm font-semibold text-[#DFC06B] hover:bg-[#0C1528]"
      >
        Update Login Credentials
      </button>
    </form>
  );
}

function BatchesAndImpactPanel({
  batches,
  users,
  metrics,
  onRefresh,
  onNotify,
  onBusy,
}: {
  batches: Batch[];
  users: User[];
  metrics: ImpactMetric[];
  onRefresh: () => Promise<void>;
  onNotify: (m: string) => void;
  onBusy: (label: string | null) => void;
}) {
  const [year, setYear] = useState(2025);
  const [endYear, setEndYear] = useState(2026);
  const [label, setLabel] = useState('');
  const [program, setProgram] = useState('M.Sc. Mathematics & Cryptography');
  const [studentsCount, setStudentsCount] = useState(60);
  const [highlight, setHighlight] = useState('');

  const addBatch = async (e: FormEvent) => {
    e.preventDefault();
    const baseSource = (label || `${year}-${endYear.toString().slice(-2)}`)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    let slug = baseSource || `${year}-${endYear.toString().slice(-2)}`;
    if (batches.some((b) => b.slug === slug)) {
      const progSuffix = program
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 20);
      slug = progSuffix ? `${slug}-${progSuffix}` : `${slug}-${Date.now().toString().slice(-4)}`;
    }
    if (batches.some((b) => b.slug === slug)) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }
    try {
      onBusy('Encrypting & Adding Batch...');
      await apiRequest('/api/admin/batches', {
        method: 'POST',
        body: JSON.stringify({
          slug,
          label: label || `${year}-${endYear.toString().slice(-2)} Batch`,
          program,
          start_year: year,
          end_year: endYear,
          students_count: studentsCount,
          highlight,
        }),
      });
      setLabel('');
      setHighlight('');
      await onRefresh();
      onNotify('Batch added!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to add batch');
    } finally {
      onBusy(null);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={addBatch} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
        <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Add Teaching Batch</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
            placeholder="Start Year"
          />
          <input
            type="number"
            value={endYear}
            onChange={(e) => setEndYear(Number(e.target.value))}
            className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
            placeholder="End Year"
          />
          <input
            type="number"
            value={studentsCount}
            onChange={(e) => setStudentsCount(Number(e.target.value))}
            className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
            placeholder="Students"
          />
        </div>
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Label (e.g. 2025–26 Batch)"
          className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
        />
        <input
          value={program}
          onChange={(e) => setProgram(e.target.value)}
          placeholder="Program"
          className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
        />
        <textarea
          rows={2}
          value={highlight}
          onChange={(e) => setHighlight(e.target.value)}
          placeholder="Batch highlight..."
          className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
        />
        <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#14213D] px-4 py-2 text-xs font-semibold text-white">
          <Plus className="h-3.5 w-3.5" /> Add Batch
        </button>
      </form>

      <div className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
        <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Batches ({batches.length})</h2>
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {batches.map((b) => {
            const liveCount = users.filter((u) => u.batch_id === b.id && u.role === 'student').length;
            const displayCount = Math.max(b.students_count || 0, liveCount);
            return (
              <div key={b.id} className="flex items-center justify-between rounded-lg bg-[#FAF7F2] px-3.5 py-2.5 text-sm">
                <div>
                  <div className="font-semibold text-[#14213D]">{b.label}</div>
                  <div className="text-xs text-[#64748B]">{b.program} • {displayCount} students</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/api/admin/batches/${b.id}`, { method: 'DELETE' });
                    await onRefresh();
                    onNotify('Batch deleted.');
                  }}
                  className="text-red-600 hover:text-red-800 p-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-2 rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
        <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Edit Impact Counters ({metrics.length})</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {metrics.map((m) => (
            <ImpactMetricEditorRow key={m.id} metric={m} onSaved={onRefresh} onNotify={onNotify} />
          ))}
        </div>
      </div>
    </div>
  );
}

function ImpactMetricEditorRow({
  metric,
  onSaved,
  onNotify,
}: {
  metric: ImpactMetric;
  onSaved: () => Promise<void>;
  onNotify: (m: string) => void;
}) {
  const [value, setValue] = useState(metric.value);
  const [detail, setDetail] = useState(metric.detail);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    await apiRequest(`/api/admin/impact/${metric.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        label: metric.label,
        value,
        detail,
        sort_order: metric.sort_order,
      }),
    });
    await onSaved();
    onNotify(`Updated "${metric.label}"!`);
  };

  return (
    <form onSubmit={save} className="rounded-xl bg-[#FAF7F2] p-4 space-y-2 border border-[#14213D]/8">
      <div className="text-xs font-bold text-[#14213D]">{metric.label}</div>
      <input value={value} onChange={(e) => setValue(e.target.value)} className="w-full rounded-lg border border-[#14213D]/20 bg-white px-2.5 py-1.5 text-sm font-semibold" />
      <input value={detail} onChange={(e) => setDetail(e.target.value)} className="w-full rounded-lg border border-[#14213D]/20 bg-white px-2.5 py-1 text-xs" />
      <button type="submit" className="rounded bg-[#14213D] px-3 py-1 text-[11px] font-semibold text-white">Save</button>
    </form>
  );
}

function AcademicsCmsPanel({
  batches,
  courses,
  lectures,
  publications,
  submissions,
  announcements,
  onRefresh,
  onNotify,
  onBusy,
}: {
  batches: Batch[];
  courses: Course[];
  lectures: Lecture[];
  publications: Publication[];
  submissions: AdminSubmissionRecord[];
  announcements: AdminAnnouncementRecord[];
  onRefresh: () => Promise<void>;
  onNotify: (m: string) => void;
  onBusy: (label: string | null) => void;
}) {
  const [gradeDrafts, setGradeDrafts] = useState<Record<number, string>>({});
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<number, string>>({});
  const [annCourseId, setAnnCourseId] = useState<number>(courses[0]?.id ?? 1);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annPinned, setAnnPinned] = useState(true);
  const [manageTab, setManageTab] = useState<'courses' | 'lectures' | 'publications'>('courses');
  const [manageSearch, setManageSearch] = useState('');
  const [courseBatchIds, setCourseBatchIds] = useState<number[]>(batches[0] ? [batches[0].id] : []);
  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDesc, setCourseDesc] = useState('');

  const toggleCourseBatch = (batchId: number) => {
    setCourseBatchIds((prev) =>
      prev.includes(batchId) ? prev.filter((id) => id !== batchId) : [...prev, batchId],
    );
  };

  const [resCourseId, setResCourseId] = useState<number>(courses[0]?.id ?? 1);
  const [resTitle, setResTitle] = useState('');
  const [resType, setResType] = useState('notes');
  const [resFormula, setResFormula] = useState('');
  const [resFileUrl, setResFileUrl] = useState('');
  const [resDueDate, setResDueDate] = useState('');

  const [lecSeries, setLecSeries] = useState('Faculty Lecture Series');
  const [lecTitle, setLecTitle] = useState('');
  const [lecDate, setLecDate] = useState('');
  const [lecSummary, setLecSummary] = useState('');

  const [pubType, setPubType] = useState('Journal Paper');
  const [pubTitle, setPubTitle] = useState('');
  const [pubVenue, setPubVenue] = useState('');
  const [pubYear, setPubYear] = useState(2026);
  const [pubAbstract, setPubAbstract] = useState('');

  const batchLabelFor = (batchId?: number | null) => {
    const b = batches.find((bat) => bat.id === batchId);
    return b ? `${b.label}${b.program ? ` • ${b.program}` : ''}` : 'General / All Batches';
  };

  const addCourse = async (e: FormEvent) => {
    e.preventDefault();
    try {
      onBusy('Publishing Course to Batches...');
      const targets: (number | null)[] = courseBatchIds.length > 0 ? courseBatchIds : [null];
      let created = 0;
      for (const batchId of targets) {
        await apiRequest('/api/admin/courses', {
          method: 'POST',
          body: JSON.stringify({
            batch_id: batchId,
            code: courseCode,
            title: courseTitle,
            description: courseDesc,
          }),
        });
        created += 1;
      }
      setCourseCode('');
      setCourseTitle('');
      setCourseDesc('');
      await onRefresh();
      onNotify(
        targets[0] === null
          ? 'General course published!'
          : `Course published to ${created} batch${created > 1 ? 'es' : ''}!`,
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to publish course');
    } finally {
      onBusy(null);
    }
  };

  const addResource = async (e: FormEvent) => {
    e.preventDefault();
    try {
      onBusy('Syncing Notes & Assignments...');
      await apiRequest('/api/admin/classroom-resources', {
        method: 'POST',
        body: JSON.stringify({
          course_id: resCourseId,
          resource_type: resType,
          title: resTitle,
          formula: resFormula,
          file_url: resFileUrl,
          due_date: resType === 'assignment' ? resDueDate : '',
        }),
      });
      setResTitle('');
      setResFormula('');
      setResFileUrl('');
      setResDueDate('');
      await onRefresh();
      onNotify('Classroom resource added!');
    } finally {
      onBusy(null);
    }
  };

  const addLecture = async (e: FormEvent) => {
    e.preventDefault();
    onBusy('Publishing Lecture Session...');
    try {
      await apiRequest('/api/admin/lectures', {
        method: 'POST',
        body: JSON.stringify({
          series_type: lecSeries,
          title: lecTitle,
          speaker: 'Prof. Namita Tiwari',
          event_date: lecDate,
          summary: lecSummary,
        }),
      });
      setLecTitle('');
      setLecDate('');
      setLecSummary('');
      await onRefresh();
      onNotify('Lecture session published!');
    } finally {
      onBusy(null);
    }
  };

  const addPublication = async (e: FormEvent) => {
    e.preventDefault();
    onBusy('Publishing Research Entry...');
    try {
      await apiRequest('/api/admin/publications', {
        method: 'POST',
        body: JSON.stringify({
          pub_type: pubType,
          title: pubTitle,
          authors: 'N. Tiwari',
          venue: pubVenue,
          year: pubYear,
          abstract: pubAbstract,
        }),
      });
      setPubTitle('');
      setPubVenue('');
      setPubAbstract('');
      await onRefresh();
      onNotify('Publication added!');
    } finally {
      onBusy(null);
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form onSubmit={addCourse} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-editorial text-xl font-bold text-[#14213D]">Add Course to Batches</h3>
          {batches.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setCourseBatchIds(
                  courseBatchIds.length === batches.length ? [] : batches.map((b) => b.id),
                )
              }
              className="text-[11px] font-semibold text-[#8A6A16] hover:underline"
            >
              {courseBatchIds.length === batches.length ? 'Clear All' : 'Select All'}
            </button>
          )}
        </div>
        <div className="rounded-lg border border-[#14213D]/15 bg-[#FAF7F2] p-2.5 space-y-2">
          <div className="text-[11px] font-medium text-[#64748B]">
            {courseBatchIds.length === 0
              ? 'No batch selected → will publish as General / All Batches'
              : `Selected ${courseBatchIds.length} batch${courseBatchIds.length > 1 ? 'es' : ''}`}
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
            {batches.map((b) => {
              const selected = courseBatchIds.includes(b.id);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => toggleCourseBatch(b.id)}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                    selected
                      ? 'bg-[#14213D] text-[#DFC06B]'
                      : 'border border-[#14213D]/20 bg-white text-[#14213D] hover:border-[#14213D]/40'
                  }`}
                >
                  {selected ? '✓ ' : '+ '}
                  {b.label}{b.program ? ` • ${b.program}` : ''}
                </button>
              );
            })}
          </div>
        </div>
        <input required value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="Code (e.g. MATH-505)" className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
        <input required value={courseTitle} onChange={(e) => setCourseTitle(e.target.value)} placeholder="Course Title" className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
        <textarea rows={2} value={courseDesc} onChange={(e) => setCourseDesc(e.target.value)} placeholder="Description..." className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
        <button type="submit" className="rounded-lg bg-[#14213D] px-4 py-2 text-xs font-semibold text-white">Publish Course</button>
      </form>

      <form onSubmit={addResource} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-3">
        <h3 className="font-editorial text-xl font-bold text-[#14213D]">Add Course Notes / Assignment</h3>
        <div className="grid grid-cols-2 gap-2">
          <select value={resCourseId} onChange={(e) => setResCourseId(Number(e.target.value))} className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm">
            {courses.map((c) => (
              <option key={c.id} value={c.id}>{c.code} ({batchLabelFor(c.batch_id)})</option>
            ))}
          </select>
          <select value={resType} onChange={(e) => setResType(e.target.value)} className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm">
            <option value="notes">Lecture Notes</option>
            <option value="recorded_lecture">Recorded Lecture</option>
            <option value="activity">Activity</option>
            <option value="assignment">Assignment</option>
          </select>
        </div>
        <input required value={resTitle} onChange={(e) => setResTitle(e.target.value)} placeholder="Resource Title" className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
        {resType === 'assignment' && (
          <div>
            <label className="block text-[11px] font-semibold text-[#8A6A16] mb-1">
              Assignment Due Date (Optional)
            </label>
            <input
              type="date"
              value={resDueDate}
              onChange={(e) => setResDueDate(e.target.value)}
              className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
            />
          </div>
        )}
        <input value={resFormula} onChange={(e) => setResFormula(e.target.value)} placeholder="Optional KaTeX Formula" className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm font-mono" />
        <CloudinaryUpload folder="notes" resourceType="raw" accept=".pdf,.ppt,.pptx" label="Upload Notes PDF" onUploaded={setResFileUrl} />
        <button type="submit" className="rounded-lg bg-[#14213D] px-4 py-2 text-xs font-semibold text-white">Add Resource</button>
      </form>

      <form onSubmit={addLecture} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-3">
        <h3 className="font-editorial text-xl font-bold text-[#14213D]">Add Lecture Series</h3>
        <select value={lecSeries} onChange={(e) => setLecSeries(e.target.value)} className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm">
          <option value="Faculty Lecture Series">Faculty Lecture Series</option>
          <option value="Student Lecture Series">Student Lecture Series</option>
        </select>
        <input required value={lecTitle} onChange={(e) => setLecTitle(e.target.value)} placeholder="Session Title" className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
        <input value={lecDate} onChange={(e) => setLecDate(e.target.value)} placeholder="Date & Time" className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
        <textarea rows={2} value={lecSummary} onChange={(e) => setLecSummary(e.target.value)} placeholder="Summary..." className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
        <button type="submit" className="rounded-lg bg-[#14213D] px-4 py-2 text-xs font-semibold text-white">Publish Lecture</button>
      </form>

      <form onSubmit={addPublication} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-3">
        <h3 className="font-editorial text-xl font-bold text-[#14213D]">Add Research Publication</h3>
        <div className="grid grid-cols-2 gap-2">
          <select value={pubType} onChange={(e) => setPubType(e.target.value)} className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm">
            <option value="Journal Paper">Journal Paper</option>
            <option value="Book Chapter">Book Chapter</option>
            <option value="Conference">Conference</option>
            <option value="Funded Project">Funded Project</option>
          </select>
          <input type="number" value={pubYear} onChange={(e) => setPubYear(Number(e.target.value))} className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
        </div>
        <input required value={pubTitle} onChange={(e) => setPubTitle(e.target.value)} placeholder="Title" className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
        <input value={pubVenue} onChange={(e) => setPubVenue(e.target.value)} placeholder="Journal / Publisher" className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
        <textarea rows={2} value={pubAbstract} onChange={(e) => setPubAbstract(e.target.value)} placeholder="Abstract..." className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
        <button type="submit" className="rounded-lg bg-[#14213D] px-4 py-2 text-xs font-semibold text-white">Publish Research</button>
      </form>

      {/* Manage Existing Content */}
      <div className="md:col-span-2 rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-editorial text-2xl font-bold text-[#14213D]">Manage Published Content</h3>
          <input
            value={manageSearch}
            onChange={(e) => setManageSearch(e.target.value)}
            placeholder="Filter courses, lectures, or publications..."
            className="w-full sm:w-72 rounded-xl border border-[#14213D]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs text-[#14213D]"
          />
        </div>

        <div className="flex flex-wrap gap-2 border-b border-[#14213D]/10 pb-3">
          {[
            { key: 'courses', label: `Courses (${courses.length})` },
            { key: 'lectures', label: `Lectures (${lectures.length})` },
            { key: 'publications', label: `Publications (${publications.length})` },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setManageTab(t.key as 'courses' | 'lectures' | 'publications')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                manageTab === t.key
                  ? 'bg-[#14213D] text-[#DFC06B]'
                  : 'border border-[#14213D]/15 bg-[#FAF7F2] text-[#14213D] hover:border-[#C59B27]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {manageTab === 'courses' && (
          <div className="grid gap-2.5 sm:grid-cols-2 max-h-80 overflow-y-auto pr-1">
            {courses
              .filter(
                (c) =>
                  !manageSearch.trim() ||
                  c.code.toLowerCase().includes(manageSearch.toLowerCase()) ||
                  c.title.toLowerCase().includes(manageSearch.toLowerCase()) ||
                  batchLabelFor(c.batch_id).toLowerCase().includes(manageSearch.toLowerCase()),
              )
              .map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#14213D]/8 bg-[#FAF7F2] px-3.5 py-2.5 text-xs">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-[#14213D]">
                      {c.code}: {c.title}
                    </div>
                    <div className="truncate text-[11px] text-[#8A6A16] mt-0.5">
                      {batchLabelFor(c.batch_id)} • {c.resources?.length ?? 0} resource(s)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/courses/${c.id}`, { method: 'DELETE' });
                      await onRefresh();
                      onNotify('Course deleted.');
                    }}
                    className="shrink-0 rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                    title="Delete Course"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            {courses.length === 0 && (
              <p className="text-sm text-[#64748B] col-span-2">No courses published yet.</p>
            )}
          </div>
        )}

        {manageTab === 'lectures' && (
          <div className="grid gap-2.5 sm:grid-cols-2 max-h-80 overflow-y-auto pr-1">
            {lectures
              .filter(
                (l) =>
                  !manageSearch.trim() ||
                  l.title.toLowerCase().includes(manageSearch.toLowerCase()),
              )
              .map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#14213D]/8 bg-[#FAF7F2] px-3.5 py-2.5 text-xs">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-[#14213D]">{l.title}</div>
                    <div className="truncate text-[11px] text-[#64748B] mt-0.5">
                      {l.series_type} {l.event_date ? `• ${l.event_date}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/lectures/${l.id}`, { method: 'DELETE' });
                      await onRefresh();
                      onNotify('Lecture deleted.');
                    }}
                    className="shrink-0 rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                    title="Delete Lecture"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            {lectures.length === 0 && (
              <p className="text-sm text-[#64748B] col-span-2">No lectures published yet.</p>
            )}
          </div>
        )}

        {manageTab === 'publications' && (
          <div className="grid gap-2.5 sm:grid-cols-2 max-h-80 overflow-y-auto pr-1">
            {publications
              .filter(
                (p) =>
                  !manageSearch.trim() ||
                  p.title.toLowerCase().includes(manageSearch.toLowerCase()) ||
                  p.pub_type.toLowerCase().includes(manageSearch.toLowerCase()),
              )
              .map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#14213D]/8 bg-[#FAF7F2] px-3.5 py-2.5 text-xs">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-[#14213D]">{p.title}</div>
                    <div className="truncate text-[11px] text-[#8A6A16] mt-0.5">
                      {p.pub_type} • {p.year}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/publications/${p.id}`, { method: 'DELETE' });
                      await onRefresh();
                      onNotify('Publication deleted.');
                    }}
                    className="shrink-0 rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                    title="Delete Publication"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Course Announcements */}
      <div className="md:col-span-2 grid gap-6 md:grid-cols-2">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              onBusy('Posting Course Announcement...');
              await apiRequest('/api/admin/announcements', {
                method: 'POST',
                body: JSON.stringify({
                  course_id: annCourseId,
                  title: annTitle,
                  body: annBody,
                  is_pinned: annPinned,
                }),
              });
              setAnnTitle('');
              setAnnBody('');
              await onRefresh();
              onNotify('Course announcement posted!');
            } finally {
              onBusy(null);
            }
          }}
          className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-3"
        >
          <h3 className="font-editorial text-xl font-bold text-[#14213D]">Post Course Announcement</h3>
          <select
            value={annCourseId}
            onChange={(e) => setAnnCourseId(Number(e.target.value))}
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>{c.code} ({batchLabelFor(c.batch_id)})</option>
            ))}
          </select>
          <input
            required
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="Announcement Title (e.g. Quiz 1 on Friday)"
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            value={annBody}
            onChange={(e) => setAnnBody(e.target.value)}
            placeholder="Details for enrolled students..."
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
          <label className="flex items-center gap-2 text-xs text-[#475569]">
            <input type="checkbox" checked={annPinned} onChange={(e) => setAnnPinned(e.target.checked)} />
            Pin notice at top of classroom
          </label>
          <button type="submit" className="rounded-lg bg-[#14213D] px-4 py-2 text-xs font-semibold text-white">
            Publish Announcement
          </button>
        </form>

        <div className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-3">
          <h3 className="font-editorial text-xl font-bold text-[#14213D]">
            Active Announcements ({announcements.length})
          </h3>
          {announcements.length === 0 ? (
            <p className="text-sm text-[#64748B]">No course announcements posted yet.</p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {announcements.map((a) => (
                <div key={a.id} className="flex items-start justify-between gap-2 rounded-lg bg-[#FAF7F2] px-3 py-2.5 text-xs">
                  <div>
                    <div className="font-bold text-[#8A6A16]">
                      {a.course_code} {a.is_pinned ? '• PINNED' : ''}
                    </div>
                    <div className="font-semibold text-[#14213D]">{a.title}</div>
                    {a.body && <div className="text-[#475569]">{a.body}</div>}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/announcements/${a.id}`, { method: 'DELETE' });
                      await onRefresh();
                      onNotify('Announcement deleted.');
                    }}
                    className="text-red-600 p-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Student Assignment Submissions Review */}
      <div className="md:col-span-2 rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-editorial text-2xl font-bold text-[#14213D]">
            Student Assignment Submissions ({submissions.length})
          </h3>
        </div>
        {submissions.length === 0 ? (
          <p className="text-sm text-[#64748B]">No assignment solutions submitted by students yet.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {submissions.map((sub) => (
              <div key={sub.id} className="rounded-xl border border-[#14213D]/10 bg-[#FAF7F2] p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#8A6A16]">
                    {sub.course_code} • {sub.assignment_title}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-semibold uppercase ${
                      sub.status === 'reviewed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {sub.status}{sub.grade ? ` • ${sub.grade}` : ''}
                  </span>
                </div>
                <div className="font-semibold text-[#14213D]">
                  {sub.student_name} <span className="font-normal text-[#64748B]">({sub.student_email})</span>
                </div>
                {sub.notes && <p className="text-[#475569] italic">&ldquo;{sub.notes}&rdquo;</p>}
                {sub.file_url && (
                  <a href={sub.file_url} target="_blank" rel="noreferrer" className="inline-block font-semibold text-[#14213D] underline">
                    Open Student Solution PDF →
                  </a>
                )}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <input
                    value={gradeDrafts[sub.id] ?? sub.grade}
                    onChange={(e) => setGradeDrafts((p) => ({ ...p, [sub.id]: e.target.value }))}
                    placeholder="Grade (e.g. A+)"
                    className="rounded-lg border border-[#14213D]/20 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    value={feedbackDrafts[sub.id] ?? sub.feedback}
                    onChange={(e) => setFeedbackDrafts((p) => ({ ...p, [sub.id]: e.target.value }))}
                    placeholder="Faculty feedback..."
                    className="col-span-2 rounded-lg border border-[#14213D]/20 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      onBusy('Saving Review & Sending Alert...');
                      await apiRequest(`/api/admin/submissions/${sub.id}/review`, {
                        method: 'PATCH',
                        body: JSON.stringify({
                          grade: gradeDrafts[sub.id] ?? sub.grade,
                          feedback: feedbackDrafts[sub.id] ?? sub.feedback,
                        }),
                      });
                      await onRefresh();
                      onNotify(`Reviewed ${sub.student_name}'s submission & notified via email!`);
                    } finally {
                      onBusy(null);
                    }
                  }}
                  className="rounded-lg bg-[#14213D] px-3 py-1.5 text-xs font-semibold text-[#DFC06B]"
                >
                  Save Review &amp; Notify
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ModerationPanel({
  presentations,
  testimonials,
  alumni,
  onRefresh,
  onNotify,
}: {
  presentations: Presentation[];
  testimonials: Testimonial[];
  alumni: AlumniProfile[];
  onRefresh: () => Promise<void>;
  onNotify: (m: string) => void;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="rounded-2xl border border-[#14213D]/12 bg-white p-5 space-y-3">
        <h3 className="font-editorial text-xl font-bold text-[#14213D]">Presentations ({presentations.length})</h3>
        {presentations.map((p) => (
          <div key={p.id} className="rounded-xl bg-[#FAF7F2] p-3.5 space-y-2 text-xs">
            <div className="flex justify-between font-semibold">
              <span className="text-[#8A6A16]">{p.student_name}</span>
              <span className="uppercase">{p.status}</span>
            </div>
            <div className="font-semibold text-[#14213D]">{p.title}</div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={async () => { await apiRequest(`/api/admin/presentations/${p.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved', is_best_pick: p.is_best_pick }) }); await onRefresh(); onNotify('Approved.'); }} className="rounded bg-emerald-700 px-2 py-1 text-white">Approve</button>
              <button type="button" onClick={async () => { await apiRequest(`/api/admin/presentations/${p.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved', is_best_pick: !p.is_best_pick }) }); await onRefresh(); onNotify('Updated Best Pick.'); }} className="rounded bg-[#C59B27] px-2 py-1 text-[#0C1528] inline-flex items-center gap-1"><Award className="h-3 w-3" /> {p.is_best_pick ? 'Unfeature' : 'Best'}</button>
              <button type="button" onClick={async () => { await apiRequest(`/api/admin/presentations/${p.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'rejected', is_best_pick: false }) }); await onRefresh(); onNotify('Rejected.'); }} className="rounded bg-red-600 px-2 py-1 text-white">Reject</button>
              <button type="button" onClick={async () => { await apiRequest(`/api/admin/presentations/${p.id}`, { method: 'DELETE' }); await onRefresh(); onNotify('Presentation deleted.'); }} className="rounded border border-red-300 bg-white px-2 py-1 text-red-700 inline-flex items-center gap-1 hover:bg-red-50"><Trash2 className="h-3 w-3" /> Delete</button>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[#14213D]/12 bg-white p-5 space-y-3">
        <h3 className="font-editorial text-xl font-bold text-[#14213D]">Testimonials ({testimonials.length})</h3>
        {testimonials.map((t) => (
          <div key={t.id} className="rounded-xl bg-[#FAF7F2] p-3.5 space-y-2 text-xs">
            <div className="flex justify-between font-semibold">
              <span className="text-[#8A6A16]">{t.name}</span>
              <span className="uppercase">{t.status}</span>
            </div>
            <p className="italic text-[#475569]">“{t.quote}”</p>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={async () => { await apiRequest(`/api/admin/testimonials/${t.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }) }); await onRefresh(); onNotify('Approved.'); }} className="rounded bg-emerald-700 px-2 py-1 text-white">Approve</button>
              <button type="button" onClick={async () => { await apiRequest(`/api/admin/testimonials/${t.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'rejected' }) }); await onRefresh(); onNotify('Rejected.'); }} className="rounded bg-red-600 px-2 py-1 text-white">Reject</button>
              <button type="button" onClick={async () => { await apiRequest(`/api/admin/testimonials/${t.id}`, { method: 'DELETE' }); await onRefresh(); onNotify('Testimonial deleted.'); }} className="rounded border border-red-300 bg-white px-2 py-1 text-red-700 inline-flex items-center gap-1 hover:bg-red-50"><Trash2 className="h-3 w-3" /> Delete</button>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[#14213D]/12 bg-white p-5 space-y-3">
        <h3 className="font-editorial text-xl font-bold text-[#14213D]">Alumni Profiles ({alumni.length})</h3>
        {alumni.map((a) => (
          <div key={a.id} className="rounded-xl bg-[#FAF7F2] p-3.5 space-y-2 text-xs">
            <div className="flex justify-between font-semibold">
              <span className="text-[#8A6A16]">{a.name}</span>
              <span className="uppercase">{a.status}</span>
            </div>
            <div className="text-[#14213D]">{a.designation} • {a.organization}</div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={async () => { await apiRequest(`/api/admin/alumni/${a.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }) }); await onRefresh(); onNotify('Approved.'); }} className="rounded bg-emerald-700 px-2 py-1 text-white">Approve</button>
              <button type="button" onClick={async () => { await apiRequest(`/api/admin/alumni/${a.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'rejected' }) }); await onRefresh(); onNotify('Rejected.'); }} className="rounded bg-red-600 px-2 py-1 text-white">Reject</button>
              <button type="button" onClick={async () => { await apiRequest(`/api/admin/alumni/${a.id}`, { method: 'DELETE' }); await onRefresh(); onNotify('Alumni profile deleted.'); }} className="rounded border border-red-300 bg-white px-2 py-1 text-red-700 inline-flex items-center gap-1 hover:bg-red-50"><Trash2 className="h-3 w-3" /> Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function InvitesPanel({
  invites,
  batches,
  onRefresh,
  onNotify,
  onBusy,
}: {
  invites: InviteRecord[];
  batches: Batch[];
  onRefresh: () => Promise<void>;
  onNotify: (m: string) => void;
  onBusy: (label: string | null) => void;
}) {
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'student' | 'alumni'>('student');
  const [batchId, setBatchId] = useState<number | ''>('');
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [bulkBatchId, setBulkBatchId] = useState<number | ''>('');
  const [bulkRole, setBulkRole] = useState<'student' | 'alumni'>('student');

  const downloadTemplate = async () => {
    const token = localStorage.getItem('namitra_token');
    const res = await fetch(`${API_BASE}/api/admin/invites/template.xlsx`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return onNotify('Could not download Excel template');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'namitra-invites-template.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  const sendBulkExcel = async (e: FormEvent) => {
    e.preventDefault();
    if (!excelFile) return;
    try {
      onBusy('Importing Excel & Dispatching Invites...');
      const fd = new FormData();
      fd.append('file', excelFile);
      if (bulkBatchId !== '') fd.append('batch_id', String(bulkBatchId));
      fd.append('default_role', bulkRole);
      const token = localStorage.getItem('namitra_token');
      const res = await fetch(`${API_BASE}/api/admin/invites/bulk-excel`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Bulk Excel invite failed');
      setExcelFile(null);
      await onRefresh();
      onNotify(`Bulk Excel complete: ${data.invited_count} invited, ${data.skipped_count} skipped.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Bulk Excel invite failed');
    } finally {
      onBusy(null);
    }
  };

  const sendInvite = async (e: FormEvent) => {
    e.preventDefault();
    try {
      onBusy('Generating Invite Token...');
      const res = await apiRequest<{ email_status: { status?: string } }>('/api/admin/invites', {
        method: 'POST',
        body: JSON.stringify({
          email,
          full_name: fullName,
          role,
          batch_id: batchId === '' ? null : batchId,
        }),
      });
      setEmail('');
      setFullName('');
      await onRefresh();
      onNotify(`Invite sent! Delivery status: ${res.email_status?.status ?? 'queued'}`);
    } finally {
      onBusy(null);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form onSubmit={sendInvite} className="lg:col-span-5 rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
        <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Send Member Invite</h2>

        <div>
          <label className="block text-xs font-semibold text-[#14213D] mb-1.5">Invite As</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                role === 'student'
                  ? 'bg-[#14213D] text-[#DFC06B]'
                  : 'border border-[#14213D]/20 bg-[#FAF7F2] text-[#14213D]'
              }`}
            >
              Current Student
            </button>
            <button
              type="button"
              onClick={() => setRole('alumni')}
              className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                role === 'alumni'
                  ? 'bg-[#14213D] text-[#DFC06B]'
                  : 'border border-[#14213D]/20 bg-[#FAF7F2] text-[#14213D]'
              }`}
            >
              Alumni
            </button>
          </div>
        </div>

        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="learner@example.com" className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
        <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name" className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
        <select value={batchId} onChange={(e) => setBatchId(e.target.value ? Number(e.target.value) : '')} className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm">
          <option value="">Select Batch (Optional)</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>{b.label}{b.program ? ` • ${b.program}` : ''}</option>
          ))}
        </select>
        <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-[#14213D] px-5 py-2.5 text-sm font-semibold text-white">
          <UserCheck className="h-4 w-4" /> Send {role === 'alumni' ? 'Alumni' : 'Student'} Invite
        </button>
      </form>

      {/* Bulk Excel (.xlsx) Invite */}
      <form onSubmit={sendBulkExcel} className="lg:col-span-5 rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Bulk Excel (.xlsx) Invite</h2>
          <button
            type="button"
            onClick={downloadTemplate}
            className="text-xs font-semibold text-[#8A6A16] hover:underline"
          >
            Download Sample .xlsx
          </button>
        </div>
        <p className="text-xs text-[#64748B]">
          Upload an Excel sheet with columns <code className="font-mono">full_name</code>, <code className="font-mono">email</code>, and optional <code className="font-mono">role</code>.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <select
            value={bulkRole}
            onChange={(e) => setBulkRole(e.target.value as 'student' | 'alumni')}
            className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-xs"
          >
            <option value="student">Default: Student</option>
            <option value="alumni">Default: Alumni</option>
          </select>
          <select
            value={bulkBatchId}
            onChange={(e) => setBulkBatchId(e.target.value ? Number(e.target.value) : '')}
            className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-xs"
          >
            <option value="">No Batch</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>{b.label}{b.program ? ` • ${b.program}` : ''}</option>
            ))}
          </select>
        </div>
        <input
          type="file"
          accept=".xlsx,.xlsm"
          required
          onChange={(e) => setExcelFile(e.target.files?.[0] ?? null)}
          className="w-full rounded-lg border border-dashed border-[#14213D]/25 bg-[#FAF7F2] px-3 py-2.5 text-xs"
        />
        <button
          type="submit"
          disabled={!excelFile}
          className="inline-flex items-center gap-2 rounded-lg bg-[#14213D] px-5 py-2.5 text-sm font-semibold text-[#DFC06B] disabled:opacity-40"
        >
          <Plus className="h-4 w-4" /> Send Bulk Excel Invites
        </button>
      </form>

      <div className="lg:col-span-7 rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-3">
        <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Invite History ({invites.length})</h2>
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {invites.map((inv) => (
            <div key={inv.id} className="flex items-center justify-between rounded-xl bg-[#FAF7F2] px-4 py-2.5 text-xs">
              <div>
                <div className="font-semibold text-[#14213D]">{inv.full_name || inv.email}</div>
                <div className="text-[#64748B]">{inv.email} • {inv.role}</div>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 font-semibold ${inv.accepted_at ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                {inv.accepted_at ? 'Accepted' : 'Pending'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MembersPromotionPanel({
  users,
  batches,
  courses,
  enrollments,
  onRefresh,
  onNotify,
  onBusy,
}: {
  users: User[];
  batches: Batch[];
  courses: Course[];
  enrollments: { id: number; course_id: number; user_id: number }[];
  onRefresh: () => Promise<void>;
  onNotify: (m: string) => void;
  onBusy: (label: string | null) => void;
}) {
  const [selectedBatchId, setSelectedBatchId] = useState<number | ''>('');
  const [enrollUserId, setEnrollUserId] = useState<number | ''>('');
  const [enrollCourseId, setEnrollCourseId] = useState<number | ''>('');
  const members = users.filter((u) => u.role !== 'admin');
  const studentsOnly = users.filter((u) => u.role === 'student');

  const selectedStudent = studentsOnly.find((s) => s.id === enrollUserId);
  const selectedStudentBatch = batches.find((b) => b.id === selectedStudent?.batch_id);
  const availableCoursesForStudent = selectedStudent?.batch_id
    ? courses.filter((c) => c.batch_id === selectedStudent.batch_id || !c.batch_id)
    : courses;

  const assignStudentBatch = async (userId: number, batchId: number | null) => {
    try {
      onBusy('Updating Batch Enrollment...');
      await apiRequest(`/api/admin/users/${userId}/batch`, {
        method: 'PATCH',
        body: JSON.stringify({ batch_id: batchId }),
      });
      await onRefresh();
      onNotify('Student batch updated!');
    } finally {
      onBusy(null);
    }
  };

  const enrollInAllBatchCourses = async () => {
    if (!selectedStudent || !selectedStudent.batch_id) return;
    try {
      onBusy('Enrolling in Batch Courses...');
      const batchCourses = courses.filter((c) => c.batch_id === selectedStudent.batch_id);
      for (const c of batchCourses) {
        await apiRequest(`/api/admin/courses/${c.id}/enroll`, {
          method: 'POST',
          body: JSON.stringify({ user_id: selectedStudent.id }),
        });
      }
      await onRefresh();
      onNotify(`Enrolled ${selectedStudent.full_name} in ${batchCourses.length} course(s) of ${selectedStudentBatch?.label ?? 'batch'}!`);
    } finally {
      onBusy(null);
    }
  };

  const assignStudentToCourse = async (e: FormEvent) => {
    e.preventDefault();
    if (enrollUserId === '' || enrollCourseId === '') return;
    try {
      onBusy('Granting Course Access...');
      await apiRequest(`/api/admin/courses/${enrollCourseId}/enroll`, {
        method: 'POST',
        body: JSON.stringify({ user_id: enrollUserId }),
      });
      await onRefresh();
      onNotify('Student added to course! Their Classrooms tab now shows its notes & assignments.');
    } finally {
      onBusy(null);
    }
  };

  const removeEnrollment = async (courseId: number, userId: number) => {
    await apiRequest(`/api/admin/courses/${courseId}/enroll/${userId}`, { method: 'DELETE' });
    await onRefresh();
    onNotify('Student removed from class.');
  };

  const promoteUser = async (userId: number, name: string) => {
    await apiRequest(`/api/admin/users/${userId}/promote-alumni`, { method: 'PATCH' });
    await onRefresh();
    onNotify(`${name} promoted from Student to Alumni!`);
  };

  const promoteBatch = async () => {
    if (selectedBatchId === '') return;
    const res = await apiRequest<{ promoted_count: number }>(
      `/api/admin/batches/${selectedBatchId}/promote-alumni`,
      { method: 'POST' },
    );
    await onRefresh();
    onNotify(`Promoted ${res.promoted_count} student(s) in batch to Alumni.`);
  };

  return (
    <div className="space-y-6">
      {/* Assign Student to Class */}
      <form onSubmit={assignStudentToCourse} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
        <div>
          <h2 className="font-editorial text-2xl font-bold text-[#14213D]">
            Add Student to Course (Notes & Assignments Access)
          </h2>
          <p className="text-xs text-[#64748B] mt-1">
            Step 1: Enroll student in a Batch below → Step 2: Add them to courses in that Batch so they receive that course&apos;s notes &amp; assignments.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={enrollUserId}
            onChange={(e) => {
              setEnrollUserId(e.target.value ? Number(e.target.value) : '');
              setEnrollCourseId('');
            }}
            className="w-full sm:w-auto sm:min-w-[220px] rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          >
            <option value="">Select Student...</option>
            {studentsOnly.map((s) => {
              const b = batches.find((bat) => bat.id === s.batch_id);
              return (
                <option key={s.id} value={s.id}>
                  {s.full_name} {b ? `(${b.label}${b.program ? ` • ${b.program}` : ''})` : '(No Batch)'}
                </option>
              );
            })}
          </select>
          <select
            value={enrollCourseId}
            onChange={(e) => setEnrollCourseId(e.target.value ? Number(e.target.value) : '')}
            className="w-full sm:w-auto sm:min-w-[240px] rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          >
            <option value="">Select Course...</option>
            {availableCoursesForStudent.map((c) => {
              const b = batches.find((bat) => bat.id === c.batch_id);
              return (
                <option key={c.id} value={c.id}>
                  {c.code}: {c.title} {b ? `[${b.label}${b.program ? ` • ${b.program}` : ''}]` : '[General]'}
                </option>
              );
            })}
          </select>
          <button
            type="submit"
            disabled={enrollUserId === '' || enrollCourseId === ''}
            className="rounded-lg bg-[#14213D] px-4 py-2 text-xs font-semibold text-[#DFC06B] disabled:opacity-40"
          >
            Add to Course
          </button>
          {selectedStudent?.batch_id && (
            <button
              type="button"
              onClick={enrollInAllBatchCourses}
              className="rounded-lg border border-[#C59B27] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#8A6A16] hover:bg-[#F5EFE3]"
            >
              Enroll in All {selectedStudentBatch?.label} Courses
            </button>
          )}
        </div>

        {enrollments.length > 0 && (
          <div className="space-y-2 pt-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[#8A6A16]">Active Class Enrollments</div>
            <div className="grid gap-2 sm:grid-cols-2">
              {enrollments.map((en) => {
                const st = users.find((u) => u.id === en.user_id);
                const co = courses.find((c) => c.id === en.course_id);
                return (
                  <div key={en.id} className="flex items-center justify-between rounded-lg bg-[#FAF7F2] px-3 py-2 text-xs">
                    <span className="truncate font-medium text-[#14213D]">
                      {st?.full_name ?? `User #${en.user_id}`} → {co?.code ?? `Course #${en.course_id}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeEnrollment(en.course_id, en.user_id)}
                      className="text-red-600 hover:text-red-800 ml-2"
                    >
                      Remove
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </form>

      <div className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
        <h2 className="font-editorial text-2xl font-bold text-[#14213D]">
          Graduate an Entire Batch (Student → Alumni)
        </h2>
        <div className="flex flex-wrap gap-3">
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value ? Number(e.target.value) : '')}
            className="w-full sm:w-auto sm:min-w-[240px] rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          >
            <option value="">Select Batch to Graduate...</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>{b.label}{b.program ? ` • ${b.program}` : ''}</option>
            ))}
          </select>
          <button
            type="button"
            disabled={selectedBatchId === ''}
            onClick={promoteBatch}
            className="rounded-lg bg-[#14213D] px-4 py-2 text-xs font-semibold text-[#DFC06B] disabled:opacity-40"
          >
            Promote Entire Batch to Alumni
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-3">
        <h2 className="font-editorial text-2xl font-bold text-[#14213D]">
          Registered Members ({members.length})
        </h2>
        {members.length === 0 ? (
          <p className="text-sm text-[#64748B]">No Students or Alumni have accepted invites yet.</p>
        ) : (
          <div className="space-y-2">
            {members.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FAF7F2] px-4 py-3 text-sm">
                <div>
                  <div className="font-semibold text-[#14213D]">{m.full_name}</div>
                  <div className="text-xs text-[#64748B]">{m.email}</div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={m.batch_id ?? ''}
                    onChange={(e) =>
                      assignStudentBatch(m.id, e.target.value ? Number(e.target.value) : null)
                    }
                    className="rounded-lg border border-[#14213D]/20 bg-white px-2.5 py-1 text-xs text-[#14213D]"
                  >
                    <option value="">No Batch</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>{b.label}{b.program ? ` • ${b.program}` : ''}</option>
                    ))}
                  </select>
                  <span className="rounded-full bg-[#14213D]/10 px-3 py-1 text-xs font-semibold uppercase text-[#14213D]">
                    {m.role}
                  </span>
                  {m.role === 'student' && (
                    <button
                      type="button"
                      onClick={() => promoteUser(m.id, m.full_name)}
                      className="rounded-lg bg-[#C59B27] px-3 py-1.5 text-xs font-semibold text-[#0C1528] hover:bg-[#DFC06B]"
                    >
                      Promote to Alumni
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function BatchDirectoryPanel({
  batches,
  users,
  courses,
  onRefresh,
  onNotify,
  onBusy,
  onOpenAcademics,
  onOpenAttendance,
}: {
  batches: Batch[];
  users: User[];
  courses: Course[];
  onRefresh: () => Promise<void>;
  onNotify: (m: string) => void;
  onBusy: (label: string | null) => void;
  onOpenAcademics: () => void;
  onOpenAttendance: () => void;
}) {
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(batches[0]?.id ?? null);
  const [studentSearch, setStudentSearch] = useState('');
  const [assignStudentId, setAssignStudentId] = useState<number | ''>('');
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDesc, setCourseDesc] = useState('');

  useEffect(() => {
    if (!selectedBatchId && batches[0]) {
      setSelectedBatchId(batches[0].id);
    } else if (selectedBatchId && !batches.some((b) => b.id === selectedBatchId)) {
      setSelectedBatchId(batches[0]?.id ?? null);
    }
  }, [batches, selectedBatchId]);

  const activeBatch = batches.find((b) => b.id === selectedBatchId) ?? batches[0] ?? null;
  const allStudents = users.filter((u) => u.role === 'student');
  const batchStudents = activeBatch
    ? allStudents
        .filter((u) => u.batch_id === activeBatch.id)
        .filter(
          (u) =>
            !studentSearch.trim() ||
            u.full_name.toLowerCase().includes(studentSearch.toLowerCase()) ||
            u.email.toLowerCase().includes(studentSearch.toLowerCase()),
        )
    : [];
  const otherStudents = activeBatch ? allStudents.filter((u) => u.batch_id !== activeBatch.id) : [];
  const batchCourses = activeBatch ? courses.filter((c) => c.batch_id === activeBatch.id) : [];
  const unassignedCount = allStudents.filter((u) => !u.batch_id).length;

  const assignToBatch = async (userId: number, batchId: number | null) => {
    try {
      onBusy(batchId ? 'Assigning student & syncing courses...' : 'Removing student from batch...');
      await apiRequest(`/api/admin/users/${userId}/batch`, {
        method: 'PATCH',
        body: JSON.stringify({ batch_id: batchId }),
      });
      setAssignStudentId('');
      await onRefresh();
      onNotify(batchId ? 'Student added to batch & enrolled in its courses!' : 'Student removed from batch.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update batch assignment');
    } finally {
      onBusy(null);
    }
  };

  const addCourseToBatch = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeBatch || !courseCode.trim() || !courseTitle.trim()) return;
    try {
      onBusy('Creating course & enrolling batch students...');
      await apiRequest('/api/admin/courses', {
        method: 'POST',
        body: JSON.stringify({
          batch_id: activeBatch.id,
          code: courseCode.trim(),
          title: courseTitle.trim(),
          level: activeBatch.program || 'M.Sc.',
          semester: 'Current',
          description: courseDesc.trim(),
          objectives: '',
          outcomes: '',
          syllabus_modules: '',
          is_featured: true,
        }),
      });
      setCourseCode('');
      setCourseTitle('');
      setCourseDesc('');
      setShowAddCourse(false);
      await onRefresh();
      onNotify(`Course published to ${activeBatch.label} and all its students enrolled!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to add course');
    } finally {
      onBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Summary Bar */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#14213D]/12 bg-white p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Total Teaching Batches</div>
          <div className="mt-1 font-editorial text-3xl font-bold text-[#14213D]">{batches.length}</div>
        </div>
        <div className="rounded-2xl border border-[#14213D]/12 bg-white p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Students in Batches</div>
          <div className="mt-1 font-editorial text-3xl font-bold text-[#14213D]">
            {allStudents.length - unassignedCount}
            <span className="ml-2 text-xs font-normal text-[#64748B]">({unassignedCount} unassigned)</span>
          </div>
        </div>
        <div className="rounded-2xl border border-[#14213D]/12 bg-white p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Batch Courses</div>
          <div className="mt-1 font-editorial text-3xl font-bold text-[#14213D]">
            {courses.filter((c) => c.batch_id !== null).length}
          </div>
        </div>
      </div>

      {/* Batch Selector Strip */}
      <div className="rounded-2xl border border-[#14213D]/12 bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-editorial text-xl font-bold text-[#14213D]">Select a Batch to Inspect</h2>
          <span className="text-xs text-[#64748B]">Click any batch card to view its students & courses</span>
        </div>
        {batches.length === 0 ? (
          <p className="text-sm text-[#64748B]">No batches created yet. Create one in Batches & Impact.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {batches.map((b) => {
              const stuCount = allStudents.filter((u) => u.batch_id === b.id).length;
              const crsCount = courses.filter((c) => c.batch_id === b.id).length;
              const isSelected = activeBatch?.id === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedBatchId(b.id)}
                  className={`text-left rounded-xl border p-4 transition-all ${
                    isSelected
                      ? 'border-[#14213D] bg-[#14213D] text-white shadow-sm'
                      : 'border-[#14213D]/12 bg-[#FAF7F2] text-[#14213D] hover:border-[#C59B27]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-editorial text-lg font-bold">{b.label}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        isSelected ? 'bg-[#C59B27] text-[#0C1528]' : 'bg-[#14213D]/10 text-[#14213D]'
                      }`}
                    >
                      {stuCount} {stuCount === 1 ? 'Student' : 'Students'}
                    </span>
                  </div>
                  <div className={`mt-1 text-xs ${isSelected ? 'text-white/80' : 'text-[#64748B]'}`}>
                    {b.program || 'General Program'}
                  </div>
                  <div className={`mt-2 text-[11px] font-medium ${isSelected ? 'text-[#DFC06B]' : 'text-[#8A6A16]'}`}>
                    {crsCount} {crsCount === 1 ? 'Course' : 'Courses'} linked
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Selected Batch Systematic Workspace */}
      {activeBatch && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Students Column */}
          <div className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-editorial text-xl font-bold text-[#14213D]">
                  Students in {activeBatch.label} ({allStudents.filter((u) => u.batch_id === activeBatch.id).length})
                </h3>
                <p className="text-xs text-[#64748B]">{activeBatch.program}</p>
              </div>
            </div>

            {/* Quick Assign Student to this Batch */}
            {otherStudents.length > 0 && (
              <div className="flex flex-wrap gap-2 rounded-xl border border-[#14213D]/10 bg-[#FAF7F2] p-3">
                <select
                  value={assignStudentId}
                  onChange={(e) => setAssignStudentId(e.target.value ? Number(e.target.value) : '')}
                  className="flex-1 min-w-[180px] rounded-lg border border-[#14213D]/20 bg-white px-3 py-1.5 text-xs text-[#14213D]"
                >
                  <option value="">+ Add student to this batch...</option>
                  {otherStudents.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.full_name} ({st.email})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!assignStudentId}
                  onClick={() => assignStudentId && assignToBatch(Number(assignStudentId), activeBatch.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#14213D] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                >
                  <UserPlus className="h-3.5 w-3.5" /> Assign
                </button>
              </div>
            )}

            {/* Search Students */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
              <input
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Filter students by name or email..."
                className="w-full rounded-lg border border-[#14213D]/15 pl-8 pr-3 py-2 text-xs"
              />
            </div>

            {/* Students List */}
            {batchStudents.length === 0 ? (
              <p className="rounded-xl bg-[#FAF7F2] p-4 text-center text-xs text-[#64748B]">
                No students in this batch yet. Use the selector above or Members & Promotion to assign students.
              </p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {batchStudents.map((st, idx) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#14213D]/8 bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#14213D] truncate">
                        <span className="mr-1.5 text-xs text-[#8A6A16]">#{idx + 1}</span>
                        {st.full_name}
                      </div>
                      <div className="text-xs text-[#64748B] truncate">{st.email}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => assignToBatch(st.id, null)}
                      title="Remove from this batch"
                      className="shrink-0 rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Courses Column */}
          <div className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-editorial text-xl font-bold text-[#14213D]">
                  Courses in {activeBatch.label} ({batchCourses.length})
                </h3>
                <p className="text-xs text-[#64748B]">All batch students are automatically enrolled in these courses</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddCourse((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#14213D] px-3 py-1.5 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> {showAddCourse ? 'Cancel' : 'Add Course'}
              </button>
            </div>

            {showAddCourse && (
              <form onSubmit={addCourseToBatch} className="rounded-xl border border-[#14213D]/15 bg-[#FAF7F2] p-4 space-y-2.5">
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    required
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    placeholder="Course Code (e.g. B261001T)"
                    className="rounded-lg border border-[#14213D]/20 bg-white px-3 py-1.5 text-xs"
                  />
                  <input
                    required
                    value={courseTitle}
                    onChange={(e) => setCourseTitle(e.target.value)}
                    placeholder="Course Title"
                    className="rounded-lg border border-[#14213D]/20 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <input
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                  placeholder="Short description (optional)"
                  className="w-full rounded-lg border border-[#14213D]/20 bg-white px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#C59B27] px-3.5 py-1.5 text-xs font-semibold text-[#0C1528]"
                >
                  Save & Enroll Batch Students
                </button>
              </form>
            )}

            {batchCourses.length === 0 ? (
              <p className="rounded-xl bg-[#FAF7F2] p-4 text-center text-xs text-[#64748B]">
                No courses linked to this batch yet. Click &ldquo;Add Course&rdquo; above to create one.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {batchCourses.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-[#14213D]/10 bg-[#FAF7F2] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-[#14213D]">
                          {c.code}: {c.title}
                        </div>
                        {c.description && <p className="mt-0.5 text-xs text-[#64748B] line-clamp-2">{c.description}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/api/admin/courses/${c.id}`, { method: 'DELETE' });
                          await onRefresh();
                          onNotify('Course deleted.');
                        }}
                        className="text-red-600 hover:text-red-800 p-1 shrink-0"
                        title="Delete course"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#14213D]/8 text-[11px]">
                      <span className="text-[#64748B]">
                        {c.resources?.length ?? 0} study materials • {allStudents.filter((u) => u.batch_id === activeBatch.id).length} students
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={onOpenAcademics}
                          className="font-semibold text-[#14213D] hover:underline"
                        >
                          Notes & CMS →
                        </button>
                        <button
                          type="button"
                          onClick={onOpenAttendance}
                          className="font-semibold text-[#8A6A16] hover:underline"
                        >
                          Take Attendance →
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
