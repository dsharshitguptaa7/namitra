import { Briefcase, MapPin, Search, Send } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest, type AlumniProfile } from '../../api/client';

export function InDashboardAlumni({
  allowMentorshipRequest = false,
  onRequestSent,
}: {
  allowMentorshipRequest?: boolean;
  onRequestSent?: (mentorName: string) => void;
}) {
  const [alumni, setAlumni] = useState<AlumniProfile[]>([]);
  const [search, setSearch] = useState('');
  const [activeMentor, setActiveMentor] = useState<AlumniProfile | null>(null);
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    apiRequest<AlumniProfile[]>('/api/public/alumni').then(setAlumni).catch(console.error);
  }, []);

  const filtered = alumni.filter((a) => {
    const q = search.toLowerCase();
    return (
      !q ||
      a.name.toLowerCase().includes(q) ||
      a.organization.toLowerCase().includes(q) ||
      a.industry.toLowerCase().includes(q) ||
      a.batch_label.toLowerCase().includes(q)
    );
  });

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
    const mentorName = activeMentor.name;
    setActiveMentor(null);
    setTopic('');
    setMessage('');
    onRequestSent?.(mentorName);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#14213D]/12 bg-white p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-editorial text-2xl font-bold text-[#14213D]">
            Alumni Directory — Where Are They Now?
          </h2>
          <p className="text-xs text-[#64748B]">Connect with verified alumni across industry and research.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, batch, industry..."
            className="w-full rounded-xl border border-[#14213D]/20 bg-[#FAF7F2] py-2 pl-9 pr-3 text-xs"
          />
        </div>
      </div>

      {activeMentor && (
        <form onSubmit={sendRequest} className="rounded-2xl border border-[#C59B27] bg-white p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-xl font-bold text-[#14213D]">
              Request Mentorship from {activeMentor.name}
            </h3>
            <button type="button" onClick={() => setActiveMentor(null)} className="text-xs text-[#64748B]">
              Cancel
            </button>
          </div>
          <input
            required
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Topic (e.g. Post-Quantum Cryptography / Ph.D. Guidance)"
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
          <textarea
            required
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Introduce yourself and what guidance you're looking for..."
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#14213D] px-4 py-2 text-xs font-semibold text-white">
            <Send className="h-3.5 w-3.5" /> Send Request
          </button>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((a) => (
          <div key={a.id} className="flex flex-col justify-between rounded-2xl border border-[#14213D]/12 bg-white p-5 shadow-xs space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="rounded-md bg-[#F3EDE2] px-2 py-0.5 font-semibold text-[#8A6A16]">
                  Batch {a.batch_label}
                </span>
                {a.available_for_mentorship && (
                  <span className="text-[11px] font-semibold text-emerald-700">● Open to Mentor</span>
                )}
              </div>
              <div className="font-editorial text-xl font-bold text-[#14213D]">{a.name}</div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#14213D]/85">
                <Briefcase className="h-3.5 w-3.5 text-[#C59B27]" />
                {a.designation}
              </div>
              <div className="text-xs text-[#64748B]">{a.organization}</div>
              {a.location && (
                <div className="inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                  <MapPin className="h-3 w-3" /> {a.location}
                </div>
              )}
              <p className="text-xs italic text-[#475569] line-clamp-3">“{a.story}”</p>
            </div>

            {allowMentorshipRequest && a.available_for_mentorship && a.user_id && (
              <button
                type="button"
                onClick={() => setActiveMentor(a)}
                className="w-full rounded-lg bg-[#14213D] py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#0C1528]"
              >
                Request Mentorship
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
