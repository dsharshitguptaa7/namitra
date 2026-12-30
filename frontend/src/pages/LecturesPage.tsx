import { Calendar, Mic2, PlayCircle, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, type Lecture } from '../api/client';

const SERIES_TABS = ['All', 'Faculty Lecture Series', 'Student Lecture Series'] as const;

export function LecturesPage() {
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [activeTab, setActiveTab] = useState<string>('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const query = activeTab === 'All' ? '' : `?series_type=${encodeURIComponent(activeTab)}`;
    setLoading(true);
    apiRequest<Lecture[]>(`/api/public/lectures${query}`)
      .then(setLectures)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [activeTab]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-3 border-b border-[#14213D]/10 pb-8">
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
          Teaching &amp; Courses • 06 Academic Lecture Series
        </div>
        <h1 className="font-editorial text-4xl font-bold text-[#14213D] sm:text-5xl">
          Faculty & Student Lecture Series
        </h1>
        <p className="text-base text-[#475569] max-w-2xl">
          Expert talks and invited sessions alongside student-led seminars showcasing original research and mathematical ideas.
        </p>

        <div className="flex flex-wrap gap-2 pt-3">
          {SERIES_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                activeTab === tab
                  ? 'bg-[#14213D] text-[#DFC06B]'
                  : 'border border-[#14213D]/15 bg-white text-[#14213D] hover:border-[#C59B27]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#64748B]">Loading lecture series...</div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {lectures.map((lec) => (
            <article
              key={lec.id}
              className="flex flex-col justify-between rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-sm space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8A6A16]">
                    <Mic2 className="h-3.5 w-3.5" />
                    {lec.series_type}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      lec.status === 'Upcoming'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {lec.status}
                  </span>
                </div>

                <h2 className="font-editorial text-2xl font-bold text-[#14213D]">{lec.title}</h2>
                <p className="text-sm text-[#475569] leading-relaxed">{lec.summary}</p>
              </div>

              <div className="space-y-3 pt-3 border-t border-[#14213D]/8">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#14213D]">
                    <User className="h-3.5 w-3.5 text-[#C59B27]" />
                    {lec.speaker}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#C59B27]" />
                    {lec.event_date}
                  </span>
                </div>

                {lec.video_url && (
                  <a
                    href={lec.video_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14213D] hover:text-[#8A6A16]"
                  >
                    <PlayCircle className="h-4 w-4" /> Watch Recorded Session →
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
