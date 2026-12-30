import { Briefcase, GraduationCap, MapPin, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, type AlumniProfile } from '../api/client';

export function AlumniPage() {
  const [alumni, setAlumni] = useState<AlumniProfile[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<AlumniProfile[]>('/api/public/alumni')
      .then(setAlumni)
      .catch(console.error)
      .finally(() => setLoading(false));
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

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-4 border-b border-[#14213D]/10 pb-8">
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
          Community &amp; Legacy • 10 Alumni Directory
        </div>
        <h1 className="font-editorial text-4xl font-bold text-[#14213D] sm:text-5xl">
          My Alumni Network — Where Are They Now?
        </h1>
        <p className="text-base text-[#475569] max-w-2xl">
          Consent-driven directory of Prof. Namita Tiwari’s alumni across cryptography, cybersecurity, quantitative finance, and doctoral research.
        </p>

        <div className="relative max-w-md pt-2">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name, batch, industry, or organization..."
            className="w-full rounded-xl border border-[#14213D]/20 bg-white py-2.5 pl-10 pr-4 text-sm"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#64748B]">Loading alumni directory...</div>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {filtered.map((a) => (
            <div
              key={a.id}
              className="flex flex-col justify-between rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-sm space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-[#F3EDE2] px-2.5 py-1 text-xs font-semibold text-[#8A6A16]">
                    Batch {a.batch_label}
                  </span>
                  {a.available_for_mentorship && (
                    <span className="text-[11px] font-semibold text-emerald-700">● Open to Mentor</span>
                  )}
                </div>

                <div>
                  <h2 className="font-editorial text-2xl font-bold text-[#14213D]">{a.name}</h2>
                  <div className="flex items-center gap-1.5 text-sm font-medium text-[#14213D]/85 mt-0.5">
                    <Briefcase className="h-3.5 w-3.5 text-[#C59B27]" />
                    {a.designation}
                  </div>
                  <div className="text-xs text-[#64748B]">{a.organization} • {a.industry}</div>
                </div>

                <div className="flex flex-wrap gap-3 text-xs text-[#64748B]">
                  {a.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {a.location}
                    </span>
                  )}
                  {a.higher_education && (
                    <span className="inline-flex items-center gap-1">
                      <GraduationCap className="h-3 w-3" /> {a.higher_education}
                    </span>
                  )}
                </div>

                <p className="text-sm italic leading-relaxed text-[#475569]">“{a.story}”</p>
              </div>

              <div className="pt-3 border-t border-[#14213D]/8">
                <Link to="/mentorship" className="text-xs font-semibold text-[#14213D] hover:text-[#8A6A16]">
                  Connect for Mentorship →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
