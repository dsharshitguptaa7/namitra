import { BookMarked } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, type Publication } from '../api/client';
import { MathFormula } from '../components/MathFormula';

const TYPES = ['All', 'Journal Paper', 'Book Chapter', 'Funded Project', 'Conference'] as const;

export function ResearchPage() {
  const [filter, setFilter] = useState<string>('All');
  const [items, setItems] = useState<Publication[]>([]);

  useEffect(() => {
    const query = filter === 'All' ? '' : `?pub_type=${encodeURIComponent(filter)}`;
    apiRequest<Publication[]>(`/api/public/publications${query}`).then(setItems).catch(console.error);
  }, [filter]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-3 border-b border-[#14213D]/10 pb-8">
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
          Section 11 • Research & Publications
        </div>
        <h1 className="font-editorial text-4xl font-bold text-[#14213D] sm:text-5xl">
          Research, Books & Academic Collaborations
        </h1>
        <p className="text-base text-[#475569] max-w-2xl">
          Peer-reviewed contributions managed directly from the Faculty Admin Dashboard.
        </p>

        <div className="flex flex-wrap gap-2 pt-3">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                filter === t
                  ? 'bg-[#14213D] text-[#DFC06B]'
                  : 'border border-[#14213D]/15 bg-white text-[#14213D] hover:border-[#C59B27]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-5">
        {items.map((pub) => (
          <article key={pub.id} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F3EDE2] px-2.5 py-1 text-xs font-semibold text-[#8A6A16]">
                <BookMarked className="h-3.5 w-3.5" />
                {pub.pub_type}
              </span>
              <span className="text-xs font-semibold text-[#64748B]">{pub.year}</span>
            </div>
            <h2 className="font-editorial text-2xl font-bold text-[#14213D]">{pub.title}</h2>
            <div className="text-xs font-medium text-[#475569]">
              {pub.authors} • <span className="italic">{pub.venue}</span>
            </div>
            <p className="text-sm leading-relaxed text-[#475569]">{pub.abstract}</p>
            {pub.formula && (
              <div className="rounded-lg bg-[#FAF7F2] px-4 py-2.5 text-sm text-[#14213D] border border-[#14213D]/8 overflow-x-auto">
                <MathFormula tex={pub.formula} />
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
