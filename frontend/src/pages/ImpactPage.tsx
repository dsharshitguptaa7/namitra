import { Award, BarChart3, GraduationCap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, type OverviewResponse } from '../api/client';

export function ImpactPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);

  useEffect(() => {
    apiRequest<OverviewResponse>('/api/public/overview').then(setData).catch(console.error);
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-12">
      <div className="space-y-3 border-b border-[#14213D]/10 pb-8">
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
          Section 12 • My Academic Impact Dashboard
        </div>
        <h1 className="font-editorial text-4xl font-bold text-[#14213D] sm:text-5xl">
          Cumulative Academic Impact
        </h1>
        <p className="text-base text-[#475569] max-w-2xl">
          Live ecosystem metrics from Neon PostgreSQL—tracking learners taught, batches mentored, alumni connected, and knowledge archived.
        </p>
      </div>

      {!data ? (
        <div className="py-12 text-center text-sm text-[#64748B]">Loading impact metrics...</div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {data.impact_metrics.map((m) => (
              <div key={m.id} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-sm space-y-1">
                <BarChart3 className="h-5 w-5 text-[#C59B27] mb-2" />
                <div className="font-editorial text-4xl font-bold text-[#14213D]">{m.value}</div>
                <div className="text-sm font-semibold text-[#14213D]">{m.label}</div>
                <div className="text-xs text-[#64748B]">{m.detail}</div>
              </div>
            ))}
          </div>

          <section className="rounded-2xl border border-[#14213D]/12 bg-white p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2 font-editorial text-2xl font-bold text-[#14213D]">
              <GraduationCap className="h-5 w-5 text-[#C59B27]" />
              Cohort Size Progression
            </div>
            <div className="space-y-3">
              {data.batches.map((b) => (
                <div key={b.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#14213D]">
                    <span>{b.label} — {b.program}</span>
                    <span>{b.students_count} students</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#FAF7F2]">
                    <div
                      className="h-full rounded-full bg-[#14213D]"
                      style={{ width: `${Math.min(100, (b.students_count / 75) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="rounded-2xl bg-[#14213D] p-8 text-[#FAF7F2] flex items-center gap-4">
            <Award className="h-8 w-8 shrink-0 text-[#DFC06B]" />
            <p className="text-sm leading-relaxed text-slate-200">
              All metrics and cohort records can be updated anytime from the <span className="font-semibold text-white">Faculty Admin Dashboard</span>.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
