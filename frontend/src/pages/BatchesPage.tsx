import { Award, GraduationCap, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, type Batch } from '../api/client';

export function BatchesPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<Batch[]>('/api/public/batches')
      .then((res) => {
        setBatches(res);
        if (res.length > 0) setSelectedId(res[res.length - 1].id);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const active = batches.find((b) => b.id === selectedId) ?? batches[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-3 border-b border-[#14213D]/10 pb-8">
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
          Signature Feature 01 • My Teaching Legacy
        </div>
        <h1 className="font-editorial text-4xl font-bold text-[#14213D] sm:text-5xl">
          Interactive Batch Timeline
        </h1>
        <p className="text-base text-[#475569] max-w-2xl">
          Select any cohort to explore its academic highlights, featured student presentations, and alumni journeys.
        </p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#64748B]">Loading batches...</div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2.5">
            {batches.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedId(b.id)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                  active?.id === b.id
                    ? 'bg-[#14213D] text-[#DFC06B] shadow-md'
                    : 'border border-[#14213D]/15 bg-white text-[#14213D] hover:border-[#C59B27]'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          {active && (
            <div className="rounded-2xl border border-[#14213D]/12 bg-white p-8 shadow-sm space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#14213D]/8 pb-5">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8A6A16]">
                    <GraduationCap className="h-4 w-4" />
                    {active.program}
                  </div>
                  <h2 className="font-editorial text-3xl font-bold text-[#14213D]">{active.label}</h2>
                </div>
                <div className="inline-flex items-center gap-2 rounded-xl bg-[#FAF7F2] px-4 py-2 text-sm font-semibold text-[#14213D]">
                  <Users className="h-4 w-4 text-[#C59B27]" />
                  {active.students_count} Students
                </div>
              </div>

              <p className="text-base leading-relaxed text-[#475569]">{active.highlight}</p>

              <div className="grid gap-5 md:grid-cols-2">
                <div className="rounded-xl bg-[#FAF7F2] p-5 border border-[#14213D]/8">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8A6A16] mb-1.5">
                    <Award className="h-3.5 w-3.5" /> Top Student Presentation
                  </div>
                  <div className="font-semibold text-[#14213D]">{active.top_presentation || '—'}</div>
                </div>
                <div className="rounded-xl bg-[#FAF7F2] p-5 border border-[#14213D]/8">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#8A6A16] mb-1.5">
                    Alumni Spotlight
                  </div>
                  <div className="font-semibold text-[#14213D]">{active.alumni_sample || '—'}</div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
