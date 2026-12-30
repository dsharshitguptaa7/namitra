import { BookMarked, Check, Copy, ExternalLink, FlaskConical, Lightbulb, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { apiRequest, type FacultyProfile, type Publication } from '../api/client';
import { CryptoLoader } from '../components/CryptoLoader';
import { MathFormula } from '../components/MathFormula';

const PUB_TYPES = ['All', 'Journal Paper', 'Conference', 'Book', 'Book Chapter'] as const;
type SectionView = 'publications' | 'projects' | 'patents';

export function ResearchPage() {
  const [view, setView] = useState<SectionView>('publications');
  const [filter, setFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<Publication[]>([]);
  const [profile, setProfile] = useState<FacultyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  useEffect(() => {
    Promise.all([
      apiRequest<Publication[]>('/api/public/publications'),
      apiRequest<FacultyProfile>('/api/public/profile'),
    ])
      .then(([pubs, prof]) => {
        setItems(pubs);
        setProfile(prof);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filteredPubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((p) => {
      const matchesType = filter === 'All' || p.pub_type === filter;
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.authors.toLowerCase().includes(q) ||
        p.venue.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [items, filter, search]);

  const copyCitation = async (pub: Publication) => {
    const cite = `${pub.authors}, "${pub.title}," ${pub.venue}, ${pub.year}.${pub.doi_url ? ` ${pub.doi_url}` : ''}`;
    await navigator.clipboard.writeText(cite);
    setCopiedId(pub.id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  const cv = profile?.cv_data ?? {};
  const projects = cv.research_projects ?? [];
  const patents = cv.patents ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      {/* Research Hero */}
      <div className="space-y-4 border-b border-[#14213D]/10 pb-8">
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
          Faculty &amp; Research • 02 Research, Publications, Projects &amp; Patents
        </div>
        <h1 className="font-editorial text-4xl font-bold text-[#14213D] sm:text-5xl">
          Cryptography, Post-Quantum Security &amp; Research Portfolio
        </h1>
        <p className="text-base text-[#475569] max-w-3xl">
          Peer-reviewed SCI/Scopus journals, Springer &amp; IEEE conference proceedings, sponsored DST C3iHub research, and Indian patent filings—managed live from the Faculty Admin Dashboard.
        </p>

        {/* Top View Switcher */}
        <div className="flex flex-wrap gap-2 pt-2">
          {[
            { key: 'publications', label: `Publications (${items.length})`, icon: BookMarked },
            { key: 'projects', label: `Sponsored Projects (${projects.length})`, icon: FlaskConical },
            { key: 'patents', label: `Patents (${patents.length})`, icon: Lightbulb },
          ].map((v) => (
            <button
              key={v.key}
              type="button"
              onClick={() => setView(v.key as SectionView)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                view === v.key
                  ? 'bg-[#14213D] text-[#DFC06B] shadow-sm'
                  : 'border border-[#14213D]/15 bg-white text-[#14213D] hover:border-[#C59B27]'
              }`}
            >
              <v.icon className="h-3.5 w-3.5" />
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <CryptoLoader label="Decrypting Research Archive..." sublabel="Publications • Patents • Funded Projects" />
      ) : view === 'publications' ? (
        <div className="space-y-6">
          {/* Search + Type Filters */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {PUB_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFilter(t)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    filter === t
                      ? 'bg-[#14213D] text-[#DFC06B]'
                      : 'border border-[#14213D]/15 bg-white text-[#14213D] hover:border-[#C59B27]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, author, venue..."
                className="w-full rounded-xl border border-[#14213D]/15 bg-white pl-9 pr-3 py-2 text-xs text-[#14213D]"
              />
            </div>
          </div>

          <div className="space-y-4">
            {filteredPubs.map((pub) => (
              <article key={pub.id} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F3EDE2] px-2.5 py-1 text-xs font-semibold text-[#8A6A16]">
                    <BookMarked className="h-3.5 w-3.5" />
                    {pub.pub_type}
                  </span>
                  <span className="rounded-full bg-[#14213D]/8 px-2.5 py-0.5 text-xs font-mono font-semibold text-[#14213D]">
                    {pub.year}
                  </span>
                </div>
                <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#14213D]">{pub.title}</h2>
                <div className="text-xs font-medium text-[#475569]">
                  {pub.authors} • <span className="italic">{pub.venue}</span>
                </div>
                {pub.abstract && <p className="text-sm leading-relaxed text-[#475569]">{pub.abstract}</p>}
                {pub.formula && (
                  <div className="rounded-lg bg-[#FAF7F2] px-4 py-2.5 text-sm text-[#14213D] border border-[#14213D]/8 overflow-x-auto">
                    <MathFormula tex={pub.formula} />
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {pub.doi_url && (
                    <a
                      href={pub.doi_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#8A6A16] hover:underline"
                    >
                      View DOI <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => copyCitation(pub)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#14213D]/15 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#14213D] hover:border-[#C59B27]"
                  >
                    {copiedId === pub.id ? <Check className="h-3 w-3 text-emerald-700" /> : <Copy className="h-3 w-3" />}
                    {copiedId === pub.id ? 'Copied Citation' : 'Copy Citation'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : view === 'projects' ? (
        <div className="grid gap-6 md:grid-cols-2">
          {projects.map((pr, idx) => (
            <div key={idx} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#F3EDE2] px-3 py-1 text-xs font-bold text-[#8A6A16]">
                  {pr.amount} • {pr.agency}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    pr.status === 'Ongoing' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {pr.status}
                </span>
              </div>
              <h2 className="font-editorial text-2xl font-bold text-[#14213D]">{pr.title}</h2>
              <div className="text-xs font-mono text-[#64748B]">
                {pr.role} • {pr.period}
              </div>
              <p className="text-sm leading-relaxed text-[#475569]">{pr.summary}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {patents.map((pt, idx) => (
            <div key={idx} className="rounded-2xl border border-[#14213D]/12 bg-white p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#8A6A16]">
                  {pt.app_no}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    pt.status === 'Published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {pt.status} • {pt.date}
                </span>
              </div>
              <h3 className="font-editorial text-lg font-bold text-[#14213D]">{pt.title}</h3>
              <p className="text-xs text-[#64748B]">{pt.authors}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
