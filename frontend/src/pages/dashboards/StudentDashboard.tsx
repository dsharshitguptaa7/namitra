import {
  BookOpen,
  Briefcase,
  CalendarCheck2,
  CheckCircle2,
  Compass,
  LayoutDashboard,
  MessageSquareQuote,
  Presentation,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiRequest, type User } from '../../api/client';
import { CloudinaryUpload } from '../../components/CloudinaryUpload';
import { CipherWheel, CryptoLoader } from '../../components/CryptoLoader';
import { DashboardLayout, type DashboardNavItem } from '../../components/DashboardLayout';
import { InDashboardAlumni } from '../../components/dashboard/InDashboardAlumni';
import { InDashboardClassrooms } from '../../components/dashboard/InDashboardClassrooms';
import { InDashboardConnect } from '../../components/dashboard/InDashboardConnect';
import { InDashboardFeed } from '../../components/dashboard/InDashboardFeed';
import { StudentAttendancePanel } from '../../components/dashboard/StudentAttendancePanel';

interface MentorshipReq {
  id: number;
  mentor_name?: string;
  topic: string;
  message: string;
  status: string;
  mentor_note: string;
  session_time?: string;
  meeting_link?: string;
}

export function StudentDashboard({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [searchParams] = useSearchParams();
  const attSessionParam = searchParams.get('att_session');
  const attCodeParam = searchParams.get('att_code');
  const [tab, setTab] = useState(attSessionParam ? 'attendance' : 'overview');
  const [msg, setMsg] = useState('');

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Modern Cryptography');
  const [batchLabel, setBatchLabel] = useState('2024–25');
  const [abstract, setAbstract] = useState('');
  const [fileUrl, setFileUrl] = useState('');

  const [courseName, setCourseName] = useState('');
  const [quote, setQuote] = useState('');
  const [consent, setConsent] = useState(true);

  const [requests, setRequests] = useState<MentorshipReq[]>([]);
  const [busyLabel, setBusyLabel] = useState<string | null>(null);

  const loadRequests = () => {
    apiRequest<MentorshipReq[]>('/api/community/mentorship').then(setRequests).catch(console.error);
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const notify = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 4000);
  };

  const submitPresentation = async (e: FormEvent) => {
    e.preventDefault();
    setBusyLabel('Encrypting & Submitting Presentation...');
    try {
      await apiRequest('/api/community/presentations', {
        method: 'POST',
        body: JSON.stringify({
          student_name: user.full_name,
          batch_label: batchLabel,
          subject,
          category: 'Research',
          title,
          abstract,
          file_url: fileUrl,
          consent_public: true,
        }),
      });
      setTitle('');
      setAbstract('');
      setFileUrl('');
      notify('Presentation submitted for Faculty Admin review!');
    } finally {
      setBusyLabel(null);
    }
  };

  const submitFeedback = async (e: FormEvent) => {
    e.preventDefault();
    setBusyLabel('Submitting Course Feedback...');
    try {
      await apiRequest('/api/community/testimonials', {
        method: 'POST',
        body: JSON.stringify({
          batch_label: batchLabel,
          course_name: courseName,
          quote,
          consent_public: consent,
        }),
      });
      setCourseName('');
      setQuote('');
      notify('Feedback submitted for Faculty Admin review!');
    } finally {
      setBusyLabel(null);
    }
  };

  const navItems: DashboardNavItem[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'feed', label: 'Alumni Feed', icon: Sparkles },
    { key: 'classrooms', label: 'Classrooms & Notes', icon: BookOpen },
    { key: 'attendance', label: 'Attendance', icon: CalendarCheck2 },
    { key: 'presentations', label: 'Upload Presentation', icon: Presentation },
    { key: 'connect', label: 'Student Connect', icon: Users },
    { key: 'alumni', label: 'Alumni & Mentors', icon: Briefcase },
    { key: 'mentorship', label: 'My Mentorships', icon: Compass, badge: requests.length },
    { key: 'feedback', label: 'Course Feedback', icon: MessageSquareQuote },
  ];

  const acceptedCount = requests.filter((r) => r.status === 'accepted').length;

  return (
    <DashboardLayout
      user={user}
      roleTitle="Student Workspace"
      navItems={navItems}
      activeKey={tab}
      onSelect={setTab}
      onLogout={onLogout}
    >
      {busyLabel && <CryptoLoader variant="overlay" label={busyLabel} />}
      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{msg}</span>
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="relative overflow-hidden rounded-2xl border border-[#14213D]/15 bg-[#14213D] bg-gradient-to-r from-[#14213D] via-[#1B2C4E] to-[#0E1930] p-6 sm:p-8 text-[#FAF7F2] shadow-lg">
            <div className="bg-lattice pointer-events-none absolute inset-0 opacity-35" />
            <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <CipherWheel size={40} />
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C59B27]/40 bg-[#C59B27]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#DFC06B]">
                  <Sparkles className="h-3 w-3" /> Student Learning Hub
                </div>
                </div>
                <h1 className="font-editorial text-3xl font-bold text-white sm:text-4xl">
                  Welcome, {user.full_name}
                </h1>
                <p className="max-w-xl text-sm text-slate-300">
                  Access classroom notes, showcase your presentations, collaborate with peers, and connect with alumni mentors—all in one seamless workspace.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('presentations')}
                className="shrink-0 rounded-xl bg-[#C59B27] px-5 py-2.5 text-xs font-bold text-[#0C1528] shadow-md transition-all hover:bg-[#DFC06B]"
              >
                Upload Presentation →
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setTab('mentorship')}
              className="group rounded-2xl border border-[#14213D]/12 border-t-2 border-t-[#C59B27] bg-white p-5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="font-editorial text-3xl font-bold text-[#14213D]">{requests.length}</div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF7F2] text-[#8A6A16] group-hover:bg-[#14213D] group-hover:text-[#DFC06B]">
                  <Compass className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 text-xs font-bold text-[#14213D]">Mentorship Requests</div>
              <div className="text-[11px] text-[#64748B]">{acceptedCount} accepted by alumni</div>
            </button>

            <button
              type="button"
              onClick={() => setTab('classrooms')}
              className="group rounded-2xl border border-[#14213D]/12 border-t-2 border-t-[#C59B27] bg-white p-5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="font-editorial text-2xl font-bold text-[#14213D]">Classrooms</div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF7F2] text-[#8A6A16] group-hover:bg-[#14213D] group-hover:text-[#DFC06B]">
                  <BookOpen className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 text-xs font-bold text-[#14213D]">Notes & Recorded Lectures</div>
              <div className="text-[11px] text-[#64748B]">Open inside workspace →</div>
            </button>

            <button
              type="button"
              onClick={() => setTab('connect')}
              className="group rounded-2xl border border-[#14213D]/12 border-t-2 border-t-[#C59B27] bg-white p-5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="font-editorial text-2xl font-bold text-[#14213D]">Community</div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF7F2] text-[#8A6A16] group-hover:bg-[#14213D] group-hover:text-[#DFC06B]">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 text-xs font-bold text-[#14213D]">Student Connect Forum</div>
              <div className="text-[11px] text-[#64748B]">Peer & senior-junior Q&A →</div>
            </button>
          </div>

          <div className="rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-xs space-y-4">
            <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Quick Actions</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setTab('presentations')}
                className="flex items-start gap-3 rounded-xl border border-[#14213D]/10 bg-[#FAF7F2] p-3.5 text-left transition-all hover:border-[#C59B27] hover:bg-white"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#14213D] text-[#DFC06B]">
                  <Presentation className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#14213D]">Upload Presentation</div>
                  <div className="text-[11px] text-[#64748B]">Submit PDF / PPTX</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setTab('alumni')}
                className="flex items-start gap-3 rounded-xl border border-[#14213D]/10 bg-[#FAF7F2] p-3.5 text-left transition-all hover:border-[#C59B27] hover:bg-white"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#14213D] text-[#DFC06B]">
                  <Compass className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#14213D]">Find an Alumni Mentor</div>
                  <div className="text-[11px] text-[#64748B]">Request inside workspace</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setTab('feedback')}
                className="flex items-start gap-3 rounded-xl border border-[#14213D]/10 bg-[#FAF7F2] p-3.5 text-left transition-all hover:border-[#C59B27] hover:bg-white"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#14213D] text-[#DFC06B]">
                  <MessageSquareQuote className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#14213D]">Share Course Feedback</div>
                  <div className="text-[11px] text-[#64748B]">Consent-based testimonials</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'classrooms' && <InDashboardClassrooms />}

      {tab === 'attendance' && (
        <StudentAttendancePanel
          initialSessionId={attSessionParam ? Number(attSessionParam) : null}
          initialCode={attCodeParam}
        />
      )}

      {tab === 'presentations' && (
        <form onSubmit={submitPresentation} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
          <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Submit to Student Knowledge Hub</h2>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Presentation / Project Title" className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
          <div className="grid gap-3 sm:grid-cols-2">
            <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
            <input value={batchLabel} onChange={(e) => setBatchLabel(e.target.value)} placeholder="Batch (e.g. 2024–25)" className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
          </div>
          <textarea rows={3} value={abstract} onChange={(e) => setAbstract(e.target.value)} placeholder="Abstract..." className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
          <CloudinaryUpload folder="presentations" resourceType="raw" accept=".pdf,.ppt,.pptx" maxSizeMb={20} label="Upload Slides / PDF" onUploaded={setFileUrl} />
          {fileUrl && <div className="text-xs text-emerald-700 truncate">Attached: {fileUrl}</div>}
          <button type="submit" className="rounded-lg bg-[#14213D] px-5 py-2.5 text-sm font-semibold text-white">Submit for Approval</button>
        </form>
      )}

      {tab === 'feed' && <InDashboardFeed user={user} />}

      {tab === 'connect' && <InDashboardConnect />}

      {tab === 'alumni' && (
        <InDashboardAlumni
          allowMentorshipRequest
          onRequestSent={(mentorName) => {
            loadRequests();
            notify(`Mentorship request sent to ${mentorName}!`);
          }}
        />
      )}

      {tab === 'mentorship' && (
        <div className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-2xl font-bold text-[#14213D]">My Mentorship Requests</h2>
            <button type="button" onClick={() => setTab('alumni')} className="text-xs font-semibold text-[#8A6A16] hover:underline">
              Browse Alumni Mentors →
            </button>
          </div>
          {requests.length === 0 ? (
            <p className="text-sm text-[#64748B]">No mentorship requests sent yet.</p>
          ) : (
            <div className="space-y-3">
              {requests.map((r) => (
                <div key={r.id} className="rounded-xl bg-[#FAF7F2] p-4 text-sm space-y-2">
                  <div className="flex justify-between font-semibold">
                    <span className="text-[#14213D]">
                      {r.topic}
                      {r.mentor_name ? ` • ${r.mentor_name}` : ''}
                    </span>
                    <span className="uppercase text-xs text-[#8A6A16]">{r.status}</span>
                  </div>
                  <p className="text-xs text-[#475569]">{r.message}</p>
                  {r.mentor_note && <div className="text-xs text-emerald-800">Mentor Note: {r.mentor_note}</div>}
                  {r.status === 'accepted' && (r.session_time || r.meeting_link) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-900">
                      <span>
                        <strong>Session:</strong> {r.session_time || 'Confirmed'}
                      </span>
                      {r.meeting_link && (
                        <a
                          href={r.meeting_link}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-md bg-[#14213D] px-3 py-1 font-semibold text-[#DFC06B]"
                        >
                          Join Meeting →
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'feedback' && (
        <form onSubmit={submitFeedback} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
          <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Share Course Feedback</h2>
          <input value={courseName} onChange={(e) => setCourseName(e.target.value)} placeholder="Course Name (e.g. Modern Cryptography)" className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
          <textarea required rows={3} value={quote} onChange={(e) => setQuote(e.target.value)} placeholder="Your learning experience..." className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
          <label className="flex items-center gap-2 text-xs text-[#475569]">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            I consent to publish this testimonial publicly after Faculty Admin approval.
          </label>
          <button type="submit" className="rounded-lg bg-[#14213D] px-5 py-2.5 text-sm font-semibold text-white">Submit Feedback</button>
        </form>
      )}
    </DashboardLayout>
  );
}
