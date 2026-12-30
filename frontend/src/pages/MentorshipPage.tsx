import { CheckCircle2, Compass, GraduationCap, Send, Sparkles } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, type AlumniProfile } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function MentorshipPage() {
  const { user } = useAuth();
  const [mentors, setMentors] = useState<AlumniProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeMentor, setActiveMentor] = useState<AlumniProfile | null>(null);
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    apiRequest<AlumniProfile[]>('/api/public/alumni')
      .then((res) => setMentors(res.filter((a) => a.available_for_mentorship)))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const sendRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeMentor?.user_id) return;
    await apiRequest('/api/community/mentorship', {
      method: 'POST',
      body: JSON.stringify({
        mentor_id: activeMentor.user_id,
        topic,
        message,
      }),
    });
    setActiveMentor(null);
    setTopic('');
    setMessage('');
    setStatusMsg(`Mentorship request sent to ${activeMentor.name}!`);
    setTimeout(() => setStatusMsg(''), 4000);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-3 border-b border-[#14213D]/10 pb-8">
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
          Community &amp; Legacy • 12 Mentorship &amp; Career Connect
        </div>
        <h1 className="font-editorial text-4xl font-bold text-[#14213D] sm:text-5xl">
          Alumni-to-Student Mentorship
        </h1>
        <p className="text-base text-[#475569] max-w-2xl">
          Connect with Prof. Namita Tiwari’s alumni for career guidance, research mentorship, higher education applications, and industry insights.
        </p>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: Compass, title: 'Career Guidance', desc: 'Cryptography engineering, cybersecurity & quantitative roles' },
          { icon: Sparkles, title: 'Research Mentorship', desc: 'Paper reading, thesis direction & post-quantum topics' },
          { icon: GraduationCap, title: 'Higher Education', desc: 'M.Tech, Ph.D. & fellowship applications worldwide' },
        ].map((track) => (
          <div key={track.title} className="rounded-xl border border-[#14213D]/12 bg-white p-5 space-y-1.5">
            <track.icon className="h-5 w-5 text-[#C59B27]" />
            <div className="font-editorial text-xl font-bold text-[#14213D]">{track.title}</div>
            <p className="text-xs text-[#475569]">{track.desc}</p>
          </div>
        ))}
      </div>

      {activeMentor && (
        <form onSubmit={sendRequest} className="rounded-2xl border border-[#C59B27] bg-white p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-2xl font-bold text-[#14213D]">
              Request Mentorship from {activeMentor.name}
            </h2>
            <button type="button" onClick={() => setActiveMentor(null)} className="text-xs text-[#64748B] hover:text-[#14213D]">
              Cancel
            </button>
          </div>
          <input
            required
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Topic (e.g. Post-Quantum Cryptography Career / Ph.D. Applications)"
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
          <textarea
            required
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Introduce yourself, your batch, and what guidance you're seeking..."
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
          <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-[#14213D] px-5 py-2 text-xs font-semibold text-white">
            <Send className="h-3.5 w-3.5" /> Send Mentorship Request
          </button>
        </form>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-[#64748B]">Loading available mentors...</div>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {mentors.map((m) => (
            <div key={m.id} className="flex flex-col justify-between rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
              <div className="space-y-3">
                <div>
                  <div className="text-xs font-semibold text-emerald-700 mb-1">● Available for Mentorship</div>
                  <h2 className="font-editorial text-2xl font-bold text-[#14213D]">{m.name}</h2>
                  <div className="text-xs text-[#64748B]">
                    {m.designation} • {m.organization} (Batch {m.batch_label})
                  </div>
                </div>
                {m.mentorship_topics.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {m.mentorship_topics.map((t) => (
                      <span key={t} className="rounded-md bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-medium text-[#14213D]">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#14213D]/8 text-xs">
                {!user ? (
                  <Link to="/portal" className="font-semibold text-[#14213D] hover:text-[#8A6A16]">
                    Sign in at Portal to Request →
                  </Link>
                ) : m.user_id ? (
                  <button
                    type="button"
                    onClick={() => setActiveMentor(m)}
                    className="rounded-lg bg-[#14213D] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#0C1528]"
                  >
                    Request Mentorship
                  </button>
                ) : (
                  <span className="text-[#64748B]">Directory spotlight (invite pending account link)</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
