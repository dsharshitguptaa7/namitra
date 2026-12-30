import { Compass } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, type Initiative } from '../api/client';

export function InitiativesPage() {
  const [items, setItems] = useState<Initiative[]>([]);

  useEffect(() => {
    apiRequest<Initiative[]>('/api/public/initiatives').then(setItems).catch(console.error);
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-3 border-b border-[#14213D]/10 pb-8">
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
          Faculty &amp; Research • 03 Academic Initiatives
        </div>
        <h1 className="font-editorial text-4xl font-bold text-[#14213D] sm:text-5xl">
          Workshops, Seminars & Teaching Innovations
        </h1>
        <p className="text-base text-[#475569] max-w-2xl">
          Building collaborative spaces beyond standard coursework—from reading circles to national cryptography workshops.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {items.map((item) => (
          <div key={item.id} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[#8A6A16]">
              <span className="inline-flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5" />
                {item.category}
              </span>
              <span>{item.period}</span>
            </div>
            <h2 className="font-editorial text-2xl font-bold text-[#14213D]">{item.title}</h2>
            <p className="text-sm leading-relaxed text-[#475569]">{item.description}</p>
            <div className="rounded-lg bg-[#FAF7F2] p-3 text-xs font-medium text-emerald-800 border border-emerald-200/60">
              Impact & Outcome: {item.outcome}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
