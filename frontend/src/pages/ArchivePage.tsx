import { BookMarked, BookOpen, Compass, Mic2, Presentation as PresentationIcon, Search } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  apiRequest,
  type Course,
  type Initiative,
  type Lecture,
  type Presentation,
  type Publication,
} from '../api/client';

interface ArchiveResponse {
  query: string;
  courses: Course[];
  lectures: Lecture[];
  presentations: Presentation[];
  publications: Publication[];
  initiatives: Initiative[];
}

export function ArchivePage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ArchiveResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const runSearch = async (q: string) => {
    setLoading(true);
    try {
      const data = await apiRequest<ArchiveResponse>(`/api/public/archive?q=${encodeURIComponent(q)}`);
      setResults(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSearch('');
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runSearch(query);
  };

  const totalCount = results
    ? results.courses.length +
      results.lectures.length +
      results.presentations.length +
      results.publications.length +
      results.initiatives.length
    : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-4 border-b border-[#14213D]/10 pb-8">
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
          Signature Feature 05 • Living Academic Archive
        </div>
        <h1 className="font-editorial text-4xl font-bold text-[#14213D] sm:text-5xl">
          Searchable Digital Academic Archive
        </h1>
        <p className="text-base text-[#475569] max-w-2xl">
          Search across courses, lecture series, student presentations, research publications, and academic initiatives.
        </p>

        <form onSubmit={handleSubmit} className="flex max-w-xl gap-2 pt-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search e.g. Lattice, Elliptic, Zero-Knowledge, Galois..."
              className="w-full rounded-xl border border-[#14213D]/20 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#14213D] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#14213D] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#0C1528]"
          >
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#64748B]">Searching Living Archive...</div>
      ) : !results ? null : (
        <div className="space-y-8">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            {totalCount} archived record{totalCount === 1 ? '' : 's'} found
            {results.query ? ` for “${results.query}”` : ''}
          </div>

          {results.courses.length > 0 && (
            <ArchiveGroup title="Courses Designed" icon={BookOpen}>
              {results.courses.map((c) => (
                <ArchiveCard key={c.id} meta={`${c.code} • ${c.level}`} title={c.title} desc={c.description} />
              ))}
            </ArchiveGroup>
          )}

          {results.lectures.length > 0 && (
            <ArchiveGroup title="Academic Lecture Series" icon={Mic2}>
              {results.lectures.map((l) => (
                <ArchiveCard key={l.id} meta={`${l.series_type} • ${l.event_date}`} title={l.title} desc={l.summary} />
              ))}
            </ArchiveGroup>
          )}

          {results.presentations.length > 0 && (
            <ArchiveGroup title="Student Presentations" icon={PresentationIcon}>
              {results.presentations.map((p) => (
                <ArchiveCard
                  key={p.id}
                  meta={`${p.student_name} (${p.batch_label}) • ${p.subject}`}
                  title={p.title}
                  desc={p.abstract}
                />
              ))}
            </ArchiveGroup>
          )}

          {results.publications.length > 0 && (
            <ArchiveGroup title="Research & Publications" icon={BookMarked}>
              {results.publications.map((pub) => (
                <ArchiveCard
                  key={pub.id}
                  meta={`${pub.pub_type} • ${pub.year}`}
                  title={pub.title}
                  desc={pub.abstract}
                />
              ))}
            </ArchiveGroup>
          )}

          {results.initiatives.length > 0 && (
            <ArchiveGroup title="Academic Initiatives" icon={Compass}>
              {results.initiatives.map((init) => (
                <ArchiveCard
                  key={init.id}
                  meta={`${init.category} • ${init.period}`}
                  title={init.title}
                  desc={init.description}
                />
              ))}
            </ArchiveGroup>
          )}
        </div>
      )}
    </div>
  );
}

function ArchiveGroup({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof BookOpen;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2 font-editorial text-2xl font-bold text-[#14213D]">
        <Icon className="h-5 w-5 text-[#C59B27]" />
        {title}
      </div>
      <div className="grid gap-4 md:grid-cols-2">{children}</div>
    </section>
  );
}

function ArchiveCard({ meta, title, desc }: { meta: string; title: string; desc: string }) {
  return (
    <div className="rounded-xl border border-[#14213D]/12 bg-white p-5 space-y-1.5">
      <div className="text-[11px] font-bold uppercase tracking-wider text-[#8A6A16]">{meta}</div>
      <h3 className="font-editorial text-xl font-bold text-[#14213D]">{title}</h3>
      <p className="text-sm text-[#475569] line-clamp-2">{desc}</p>
    </div>
  );
}
