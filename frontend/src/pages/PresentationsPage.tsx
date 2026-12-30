import { Award, Presentation as PresentationIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, type Presentation } from '../api/client';

export function PresentationsPage() {
  const [items, setItems] = useState<Presentation[]>([]);
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<Presentation[]>('/api/public/presentations')
      .then(setItems)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const subjects = ['All', ...Array.from(new Set(items.map((i) => i.subject)))];
  const visible = subjectFilter === 'All' ? items : items.filter((i) => i.subject === subjectFilter);

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#14213D]/10 pb-8">
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
            Knowledge Hub • 07 Student Presentation Gallery
          </div>
          <h1 className="font-editorial text-4xl font-bold text-[#14213D] sm:text-5xl">
            Student Presentation Gallery & Knowledge Hub
          </h1>
          <p className="text-base text-[#475569] max-w-2xl">
            Curated student PPTs, project demonstrations, and research presentations across batches.
          </p>
        </div>
        <Link
          to="/portal"
          className="rounded-lg bg-[#14213D] px-4 py-2.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#0C1528]"
        >
          Submit Presentation →
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {subjects.map((sub) => (
          <button
            key={sub}
            type="button"
            onClick={() => setSubjectFilter(sub)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
              subjectFilter === sub
                ? 'bg-[#14213D] text-[#DFC06B]'
                : 'border border-[#14213D]/15 bg-white text-[#14213D]'
            }`}
          >
            {sub}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#64748B]">Loading Knowledge Hub...</div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {visible.map((p) => (
            <article key={p.id} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F3EDE2] px-2.5 py-1 text-xs font-semibold text-[#8A6A16]">
                  <PresentationIcon className="h-3.5 w-3.5" />
                  {p.subject} • {p.category}
                </span>
                {p.is_best_pick && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#C59B27]/15 px-2.5 py-1 text-xs font-semibold text-[#8A6A16]">
                    <Award className="h-3.5 w-3.5" /> Best Presentation
                  </span>
                )}
              </div>
              <h2 className="font-editorial text-2xl font-bold text-[#14213D]">{p.title}</h2>
              <p className="text-sm text-[#475569] leading-relaxed">{p.abstract}</p>
              <div className="pt-2 text-xs text-[#64748B]">
                Presented by <span className="font-semibold text-[#14213D]">{p.student_name}</span> • Batch {p.batch_label}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
