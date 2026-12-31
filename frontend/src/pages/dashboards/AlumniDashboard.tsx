import {
  Briefcase,
  CheckCircle2,
  Compass,
  LayoutDashboard,
  MessageSquareQuote,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest, type AlumniProfile, type User } from '../../api/client';
import { CipherWheel, CryptoLoader } from '../../components/CryptoLoader';
import { DashboardLayout, type DashboardNavItem } from '../../components/DashboardLayout';
import { InDashboardAlumni } from '../../components/dashboard/InDashboardAlumni';
import { InDashboardConnect } from '../../components/dashboard/InDashboardConnect';
import { InDashboardFeed } from '../../components/dashboard/InDashboardFeed';

interface MentorshipReq {
  id: number;
  student_name?: string;
  mentor_name?: string;
  topic: string;
  message: string;
  status: string;
  mentor_note: string;
  session_time?: string;
  meeting_link?: string;
}

export function AlumniDashboard({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [tab, setTab] = useState('overview');
  const [msg, setMsg] = useState('');

  const [batchLabel, setBatchLabel] = useState('2020–21');
  const [designation, setDesignation] = useState('');
  const [organization, setOrganization] = useState('');
  const [industry, setIndustry] = useState('');
  const [location, setLocation] = useState('');
  const [higherEd, setHigherEd] = useState('');
  const [story, setStory] = useState('');
  const [topics, setTopics] = useState('');
  const [availableForMentorship, setAvailableForMentorship] = useState(true);
  const [consentPublic, setConsentPublic] = useState(true);

  const [requests, setRequests] = useState<MentorshipReq[]>([]);
  const [noteById, setNoteById] = useState<Record<number, string>>({});
  const [timeById, setTimeById] = useState<Record<number, string>>({});
  const [linkById, setLinkById] = useState<Record<number, string>>({});
  const [quote, setQuote] = useState('');
  const [busyLabel, setBusyLabel] = useState<string | null>(null);

  const loadRequests = () => {
    apiRequest<MentorshipReq[]>('/api/community/mentorship').then(setRequests).catch(console.error);
  };

  useEffect(() => {
    loadRequests();
    apiRequest<AlumniProfile | null>('/api/community/alumni/me')
      .then((prof) => {
        if (!prof) return;
        setBatchLabel(prof.batch_label || '2020–21');
        setDesignation(prof.designation || '');
        setOrganization(prof.organization || '');
        setIndustry(prof.industry || '');
        setLocation(prof.location || '');
        setHigherEd(prof.higher_education || '');
        setStory(prof.story || '');
        setTopics((prof.mentorship_topics || []).join(', '));
        setAvailableForMentorship(prof.available_for_mentorship);
        setConsentPublic(prof.consent_public);
      })
      .catch(console.error);
  }, []);

  const notify = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 4000);
  };

  const saveCareerProfile = async (e: FormEvent) => {
    e.preventDefault();
    setBusyLabel('Updating Alumni Profile...');
    try {
      await apiRequest('/api/community/alumni/me', {
        method: 'PUT',
        body: JSON.stringify({
          batch_label: batchLabel,
          designation,
          organization,
          industry,
          location,
          higher_education: higherEd,
          story,
          available_for_mentorship: availableForMentorship,
          mentorship_topics: topics.split(',').map((t) => t.trim()).filter(Boolean),
          consent_public: consentPublic,
        }),
      });
      notify('Your "Where Are They Now?" profile has been saved!');
    } finally {
      setBusyLabel(null);
    }
  };

  const respondMentorship = async (id: number, status: 'accepted' | 'declined') => {
    setBusyLabel(status === 'accepted' ? 'Scheduling Mentorship Session...' : 'Updating Request...');
    try {
      await apiRequest(`/api/community/mentorship/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          mentor_note: noteById[id] || '',
          session_time: timeById[id] || '',
          meeting_link: linkById[id] || '',
        }),
      });
      loadRequests();
      notify(status === 'accepted' ? 'Mentorship accepted & session scheduled!' : 'Mentorship request declined.');
    } finally {
      setBusyLabel(null);
    }
  };

  const submitReflection = async (e: FormEvent) => {
    e.preventDefault();
    setBusyLabel('Submitting Alumni Reflection...');
    try {
      await apiRequest('/api/community/testimonials', {
        method: 'POST',
        body: JSON.stringify({
          batch_label: batchLabel,
          role_label: designation || 'Alumni',
          course_name: 'Alumni Reflection',
          quote,
          consent_public: consentPublic,
        }),
      });
      setQuote('');
      notify('Alumni reflection submitted for Faculty Admin review!');
    } finally {
      setBusyLabel(null);
    }
  };

  const pendingMentorships = requests.filter((r) => r.status === 'pending').length;

  const navItems: DashboardNavItem[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'feed', label: 'Alumni Feed', icon: Sparkles },
    { key: 'career', label: 'Where Are They Now?', icon: Briefcase },
    { key: 'mentorship', label: 'Mentorship Inbox', icon: Compass, badge: pendingMentorships },
    { key: 'connect', label: 'Student Connect', icon: Users },
    { key: 'directory', label: 'Alumni Directory', icon: Briefcase },
    { key: 'reflection', label: 'Share Reflection', icon: MessageSquareQuote },
  ];

  return (
    <DashboardLayout
      user={user}
      roleTitle="Alumni Portal"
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
                    <Sparkles className="h-3 w-3" /> Alumni Ecosystem
                  </div>
                </div>
                <h1 className="font-editorial text-3xl font-bold text-white sm:text-4xl">
                  Welcome back, {user.full_name}
                </h1>
                <p className="max-w-xl text-sm text-slate-300">
                  Update your career journey, mentor current students, and stay connected with fellow alumni—all inside your workspace.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('career')}
                className="shrink-0 rounded-xl bg-[#C59B27] px-5 py-2.5 text-xs font-bold text-[#0C1528] shadow-md transition-all hover:bg-[#DFC06B]"
              >
                Update Career Profile →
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
                <div className="font-editorial text-3xl font-bold text-[#14213D]">{pendingMentorships}</div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF7F2] text-[#8A6A16] group-hover:bg-[#14213D] group-hover:text-[#DFC06B]">
                  <Compass className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 text-xs font-bold text-[#14213D]">Pending Mentorships</div>
              <div className="text-[11px] text-[#64748B]">{requests.length} total requests</div>
            </button>

            <button
              type="button"
              onClick={() => setTab('career')}
              className="group rounded-2xl border border-[#14213D]/12 border-t-2 border-t-[#C59B27] bg-white p-5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="font-editorial text-2xl font-bold text-[#14213D]">
                  {availableForMentorship ? 'Active' : 'Paused'}
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF7F2] text-[#8A6A16] group-hover:bg-[#14213D] group-hover:text-[#DFC06B]">
                  <Briefcase className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 text-xs font-bold text-[#14213D]">Mentor Availability</div>
              <div className="text-[11px] text-[#64748B]">Batch {batchLabel}</div>
            </button>

            <button
              type="button"
              onClick={() => setTab('connect')}
              className="group rounded-2xl border border-[#14213D]/12 border-t-2 border-t-[#C59B27] bg-white p-5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="font-editorial text-2xl font-bold text-[#14213D]">Forum</div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF7F2] text-[#8A6A16] group-hover:bg-[#14213D] group-hover:text-[#DFC06B]">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 text-xs font-bold text-[#14213D]">Student Connect</div>
              <div className="text-[11px] text-[#64748B]">Answer junior questions →</div>
            </button>
          </div>
        </div>
      )}

      {tab === 'career' && (
        <form onSubmit={saveCareerProfile} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
          <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Where Are They Now? — Career Profile</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input required value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Current Designation" className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
            <input required value={organization} onChange={(e) => setOrganization(e.target.value)} placeholder="Organization / University" className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
            <input value={industry} onChange={(e) => setIndustry(e.target.value)} placeholder="Industry (e.g. Cybersecurity, Academia)" className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City / Country" className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
            <input value={batchLabel} onChange={(e) => setBatchLabel(e.target.value)} placeholder="Batch (e.g. 2020–21)" className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
            <input value={higherEd} onChange={(e) => setHigherEd(e.target.value)} placeholder="Higher Education (if any)" className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
          </div>
          <input value={topics} onChange={(e) => setTopics(e.target.value)} placeholder="Mentorship Topics (comma separated)" className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
          <textarea rows={3} value={story} onChange={(e) => setStory(e.target.value)} placeholder="Your journey or message for juniors..." className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
          <div className="space-y-2 text-xs text-[#475569]">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={availableForMentorship} onChange={(e) => setAvailableForMentorship(e.target.checked)} />
              Available to mentor current students
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={consentPublic} onChange={(e) => setConsentPublic(e.target.checked)} />
              I consent to display my career profile in the public Alumni Directory.
            </label>
          </div>
          <button type="submit" className="rounded-lg bg-[#14213D] px-5 py-2.5 text-sm font-semibold text-white">Save Career Profile</button>
        </form>
      )}

      {tab === 'mentorship' && (
        <div className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
          <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Incoming Mentorship Requests</h2>
          {requests.length === 0 ? (
            <p className="text-sm text-[#64748B]">No mentorship requests yet.</p>
          ) : (
            <div className="space-y-3">
              {requests.map((r) => (
                <div key={r.id} className="rounded-xl bg-[#FAF7F2] p-4 space-y-2 text-sm">
                  <div className="flex justify-between font-semibold">
                    <span>
                      {r.topic}
                      {r.student_name ? ` — ${r.student_name}` : ''}
                    </span>
                    <span className="uppercase text-xs text-[#8A6A16]">{r.status}</span>
                  </div>
                  <p className="text-xs text-[#475569]">{r.message}</p>
                  {r.status === 'accepted' && (r.session_time || r.meeting_link) && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-900 space-y-1">
                      {r.session_time && <div><strong>Scheduled:</strong> {r.session_time}</div>}
                      {r.meeting_link && (
                        <div>
                          <a href={r.meeting_link} target="_blank" rel="noreferrer" className="font-semibold underline">
                            Open Meeting Link →
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                  {r.status === 'pending' && (
                    <div className="space-y-2 pt-1">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          value={timeById[r.id] ?? ''}
                          onChange={(e) => setTimeById((prev) => ({ ...prev, [r.id]: e.target.value }))}
                          placeholder="Session Date & Time (e.g. Sat 5 PM IST)"
                          className="w-full rounded-lg border border-[#14213D]/20 bg-white px-3 py-1.5 text-xs"
                        />
                        <input
                          type="url"
                          value={linkById[r.id] ?? ''}
                          onChange={(e) => setLinkById((prev) => ({ ...prev, [r.id]: e.target.value }))}
                          placeholder="Meeting Link (https://meet.google.com/...)"
                          className="w-full rounded-lg border border-[#14213D]/20 bg-white px-3 py-1.5 text-xs"
                        />
                      </div>
                      <input
                        value={noteById[r.id] ?? ''}
                        onChange={(e) => setNoteById((prev) => ({ ...prev, [r.id]: e.target.value }))}
                        placeholder="Optional agenda or note for student..."
                        className="w-full rounded-lg border border-[#14213D]/20 bg-white px-3 py-1.5 text-xs"
                      />
                      <div className="flex gap-2">
                        <button type="button" onClick={() => respondMentorship(r.id, 'accepted')} className="rounded bg-emerald-700 px-3 py-1 text-xs font-semibold text-white">Accept &amp; Schedule</button>
                        <button type="button" onClick={() => respondMentorship(r.id, 'declined')} className="rounded bg-red-600 px-3 py-1 text-xs font-semibold text-white">Decline</button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'feed' && <InDashboardFeed user={user} />}

      {tab === 'connect' && <InDashboardConnect />}

      {tab === 'directory' && <InDashboardAlumni />}

      {tab === 'reflection' && (
        <form onSubmit={submitReflection} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
          <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Share an Alumni Reflection</h2>
          <textarea required rows={3} value={quote} onChange={(e) => setQuote(e.target.value)} placeholder="How did Prof. Namita Tiwari's mentorship shape your journey?" className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm" />
          <button type="submit" className="rounded-lg bg-[#14213D] px-5 py-2.5 text-sm font-semibold text-white">Submit Reflection</button>
        </form>
      )}
    </DashboardLayout>
  );
}
