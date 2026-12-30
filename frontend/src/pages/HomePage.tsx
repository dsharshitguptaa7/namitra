import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Compass,
  GraduationCap,
  Layers,
  MessageSquareQuote,
  Presentation as PresentationIcon,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, type OverviewResponse } from '../api/client';
import { CipherWheel } from '../components/CryptoLoader';
import { CryptoPlayground } from '../components/CryptoPlayground';
import { HeroCryptoCanvas } from '../components/HeroCryptoCanvas';
import { MathFormula } from '../components/MathFormula';

const HERO_SHELL = {
  brand: 'NAMITRA',
  name: 'Prof. Namita Tiwari',
  title: 'Professor, Department of Mathematics & Dean, Research and Development',
  tagline: 'Beyond the Classroom, Building Connections for Life.',
  hindi_motto: 'विद्या ददाति विनयं — शिक्षा केवल ज्ञान नहीं, पीढ़ियों को जोड़ने का सेतु है।',
  short_bio:
    'Professor of Mathematics and Dean, Research and Development at CSJM University, Kanpur, with over 14 years of teaching and research experience in cryptography and post-quantum security.',
  portrait_url: '/namita-portrait.jpg',
  years_experience: '14+ yrs',
};

export function HomePage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [error, setError] = useState('');
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null);

  useEffect(() => {
    apiRequest<OverviewResponse>('/api/public/overview')
      .then((res) => {
        setData(res);
        if (res.batches.length > 0) {
          setSelectedBatchId(res.batches[res.batches.length - 1].id);
        }
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  const profile = data?.profile ?? HERO_SHELL;
  const impact_metrics = data?.impact_metrics ?? [];
  const batches = data?.batches ?? [];
  const presentations = data?.presentations ?? [];
  const lectures = data?.lectures ?? [];
  const alumni = data?.alumni ?? [];
  const testimonials = data?.testimonials ?? [];
  const initiatives = data?.initiatives ?? [];
  const activeBatch = batches.find((b) => b.id === selectedBatchId) ?? batches[0];

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="bg-lattice relative overflow-hidden border-b border-[#14213D]/10">
        <HeroCryptoCanvas />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#C59B27]/40 bg-[#C59B27]/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#8A6A16]">
                <Sparkles className="h-3.5 w-3.5" />
                Beyond Teaching • My Academic Universe
              </div>

              <h1 className="font-editorial text-4xl font-bold leading-[1.12] text-[#14213D] sm:text-5xl lg:text-6xl">
                {profile.tagline}
              </h1>

              <p className="text-base leading-relaxed text-[#475569] sm:text-lg max-w-2xl">
                Welcome to <span className="font-semibold text-[#14213D]">{profile.brand}</span> — the living academic ecosystem of{' '}
                <span className="font-semibold text-[#14213D]">{profile.name}</span> ({profile.title}).{' '}
                {profile.short_bio}
              </p>

              {profile.hindi_motto && (
                <p className="border-l-2 border-[#C59B27] pl-4 text-sm italic text-[#14213D]/85">
                  “{profile.hindi_motto}”
                </p>
              )}

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 pt-2">
                <Link
                  to="/batches"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#14213D] px-6 py-3 text-sm font-semibold text-[#FAF7F2] shadow-md transition-all hover:bg-[#0C1528]"
                >
                  Explore Teaching Legacy
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/portal"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#14213D]/25 bg-white/80 px-6 py-3 text-sm font-semibold text-[#14213D] transition-all hover:border-[#14213D] hover:bg-white"
                >
                  Student & Alumni Portal
                </Link>
              </div>
            </div>

            {/* Faculty Portrait & Mathematical Signature Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#14213D]/15 bg-white p-4 sm:p-6 shadow-xl">
                <div className="relative min-h-[260px] sm:aspect-[4/3] w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#14213D] via-[#1B2C4E] to-[#0C1528] p-5 sm:p-6 text-[#FAF7F2] flex flex-col justify-between gap-4">
                  <div className="pointer-events-none absolute -right-10 -bottom-10 opacity-15">
                    <CipherWheel size={180} tone="light" />
                  </div>
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="rounded-full border border-[#C59B27]/40 bg-[#C59B27]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#DFC06B]">
                      Cryptography & Mathematics
                    </span>
                    <span className="font-mono text-xs text-slate-300">Z_p* • Lattice • ECC</span>
                  </div>

                  <div className="my-auto text-center space-y-2.5">
                    <div className="mx-auto h-28 w-28 overflow-hidden rounded-full border-2 border-[#C59B27] bg-[#0C1528] ring-4 ring-[#C59B27]/20 shadow-lg">
                      <img
                        src={profile.portrait_url || '/namita-portrait.jpg'}
                        alt={profile.name}
                        className="h-full w-full object-cover object-top scale-110"
                      />
                    </div>
                    <div className="font-editorial text-2xl font-bold text-white">{profile.name}</div>
                    <div className="text-xs text-slate-300 leading-relaxed max-w-xs mx-auto">{profile.title}</div>
                  </div>

                  <div className="rounded-lg bg-white/10 px-3 py-2 text-center text-xs text-[#DFC06B] backdrop-blur-sm">
                    <MathFormula tex="E(\mathbb{F}_p): y^2 \equiv x^3 + ax + b \pmod p" />
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-lg bg-[#FAF7F2] p-2.5">
                    <div className="font-editorial text-xl font-bold text-[#14213D]">{profile.years_experience}</div>
                    <div className="text-[11px] text-[#64748B]">Teaching</div>
                  </div>
                  <div className="rounded-lg bg-[#FAF7F2] p-2.5">
                    <div className="font-editorial text-xl font-bold text-[#14213D]">
                      {impact_metrics[0]?.value ?? '—'}
                    </div>
                    <div className="text-[11px] text-[#64748B]">Learners</div>
                  </div>
                  <div className="rounded-lg bg-[#FAF7F2] p-2.5">
                    <div className="font-editorial text-xl font-bold text-[#14213D]">
                      {impact_metrics[4]?.value ?? '—'}
                    </div>
                    <div className="text-[11px] text-[#64748B]">Alumni</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. DYNAMIC IMPACT STATISTICS */}
      <section className="border-b border-[#14213D]/10 bg-[#14213D] py-10 text-[#FAF7F2]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {error ? (
            <div className="text-center text-xs text-amber-200">
              Live ecosystem metrics unavailable ({error}).
            </div>
          ) : impact_metrics.length === 0 ? (
            <div className="text-center text-xs text-slate-300">
              Syncing live academic impact metrics...
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:grid-cols-7">
              {impact_metrics.map((stat) => (
                <div key={stat.id} className="space-y-1 border-l border-[#C59B27]/30 pl-4">
                  <div className="font-editorial text-3xl font-bold text-[#DFC06B]">{stat.value}</div>
                  <div className="text-xs font-semibold text-white">{stat.label}</div>
                  <div className="text-[11px] text-slate-300">{stat.detail}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* INTERACTIVE CRYPTOGRAPHY LAB */}
      <CryptoPlayground />

      {/* 3. SIGNATURE FEATURE 01: MY TEACHING LEGACY — BATCH TIMELINE */}
      {activeBatch && (
        <section className="py-16 sm:py-20 border-b border-[#14213D]/10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end mb-10">
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
                  Signature Feature 01
                </div>
                <h2 className="font-editorial text-3xl font-bold text-[#14213D] sm:text-4xl">
                  My Teaching Legacy — Batch Timeline
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-[#475569]">
                  Click any academic batch to explore its cohort highlights, top student presentations, and alumni journeys.
                </p>
              </div>
              <Link
                to="/batches"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14213D] hover:text-[#8A6A16]"
              >
                Open Full Batch Archive <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="flex flex-wrap gap-2.5 pb-6">
              {batches.map((batch) => {
                const isActive = batch.id === activeBatch.id;
                return (
                  <button
                    key={batch.id}
                    type="button"
                    onClick={() => setSelectedBatchId(batch.id)}
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                      isActive
                        ? 'bg-[#14213D] text-[#DFC06B] shadow-md'
                        : 'border border-[#14213D]/15 bg-white text-[#14213D] hover:border-[#C59B27]'
                    }`}
                  >
                    {batch.label}
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-[#14213D]/12 bg-white p-6 sm:p-8 shadow-sm">
              <div className="grid gap-6 md:grid-cols-4">
                <div className="md:col-span-2 space-y-2">
                  <div className="inline-flex items-center gap-2 rounded-md bg-[#F3EDE2] px-2.5 py-1 text-xs font-semibold text-[#8A6A16]">
                    <GraduationCap className="h-3.5 w-3.5" />
                    {activeBatch.program}
                  </div>
                  <h3 className="font-editorial text-2xl font-bold text-[#14213D]">
                    {activeBatch.label} ({activeBatch.students_count} Students)
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">{activeBatch.highlight}</p>
                </div>
                <div className="rounded-xl bg-[#FAF7F2] p-4 border border-[#14213D]/8">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#8A6A16] mb-1">
                    Featured Presentation
                  </div>
                  <div className="text-sm font-semibold text-[#14213D]">{activeBatch.top_presentation}</div>
                </div>
                <div className="rounded-xl bg-[#FAF7F2] p-4 border border-[#14213D]/8">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#8A6A16] mb-1">
                    Alumni Journey Spotlight
                  </div>
                  <div className="text-sm font-semibold text-[#14213D]">{activeBatch.alumni_sample}</div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4. LATEST STUDENT PRESENTATIONS + UPCOMING LECTURE SERIES */}
      <section className="py-16 sm:py-20 bg-[#F3EDE2]/60 border-b border-[#14213D]/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
                    Student Knowledge Hub
                  </div>
                  <h2 className="font-editorial text-3xl font-bold text-[#14213D]">
                    Latest Student Presentations
                  </h2>
                </div>
                <Link to="/presentations" className="text-sm font-semibold text-[#14213D] hover:text-[#8A6A16]">
                  View Gallery →
                </Link>
              </div>

              <div className="space-y-4">
                {presentations.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#14213D]/12 bg-white p-5 transition-shadow hover:shadow-md"
                  >
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="rounded-md bg-[#14213D]/8 px-2.5 py-0.5 text-xs font-semibold text-[#14213D]">
                        {item.subject}
                      </span>
                      <span className="rounded-md bg-[#FAF7F2] px-2.5 py-0.5 text-xs text-[#64748B]">
                        Batch {item.batch_label}
                      </span>
                      {item.is_best_pick && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#C59B27]/15 px-2.5 py-0.5 text-xs font-semibold text-[#8A6A16]">
                          <Award className="h-3 w-3" /> Best Presentation
                        </span>
                      )}
                    </div>
                    <h3 className="font-editorial text-xl font-bold text-[#14213D]">{item.title}</h3>
                    <p className="mt-1 text-sm text-[#475569]">{item.abstract}</p>
                    <div className="mt-3 text-xs font-medium text-[#64748B]">
                      Presented by <span className="text-[#14213D] font-semibold">{item.student_name}</span> • {item.category}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
                    Faculty & Student Series
                  </div>
                  <h2 className="font-editorial text-3xl font-bold text-[#14213D]">Lecture Series</h2>
                </div>
                <Link to="/lectures" className="text-sm font-semibold text-[#14213D] hover:text-[#8A6A16]">
                  All Sessions →
                </Link>
              </div>

              <div className="space-y-4">
                {lectures.map((lec) => (
                  <div key={lec.id} className="rounded-xl border border-[#14213D]/12 bg-white p-5">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#8A6A16]">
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
                    <h3 className="font-editorial text-lg font-bold text-[#14213D]">{lec.title}</h3>
                    <p className="mt-1 text-xs text-[#475569]">{lec.summary}</p>
                    <div className="mt-3 flex items-center gap-2 text-xs text-[#64748B]">
                      <Calendar className="h-3.5 w-3.5 text-[#C59B27]" />
                      <span>{lec.event_date}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. ALUMNI SPOTLIGHT */}
      <section className="py-16 sm:py-20 border-b border-[#14213D]/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end mb-10">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
                Signature Feature 03
              </div>
              <h2 className="font-editorial text-3xl font-bold text-[#14213D] sm:text-4xl">
                My Students — Where Are They Now?
              </h2>
            </div>
            <Link to="/alumni" className="text-sm font-semibold text-[#14213D] hover:text-[#8A6A16]">
              Explore Alumni Directory →
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {alumni.map((alum) => (
              <div
                key={alum.id}
                className="flex flex-col justify-between rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-[#F3EDE2] px-2.5 py-1 text-xs font-semibold text-[#8A6A16]">
                      Batch {alum.batch_label}
                    </span>
                    {alum.available_for_mentorship && (
                      <span className="text-[11px] font-semibold text-emerald-700">● Open to Mentor</span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-editorial text-2xl font-bold text-[#14213D]">{alum.name}</h3>
                    <div className="text-sm font-medium text-[#14213D]/80">{alum.designation}</div>
                    <div className="text-xs text-[#64748B]">
                      {alum.organization} • {alum.industry}
                    </div>
                  </div>
                  <p className="text-sm italic leading-relaxed text-[#475569]">“{alum.story}”</p>
                </div>
                <div className="mt-5 pt-4 border-t border-[#14213D]/8">
                  <Link
                    to="/mentorship"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14213D] hover:text-[#8A6A16]"
                  >
                    Request Mentorship <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. TESTIMONIALS & RECENT INITIATIVES */}
      <section className="py-16 sm:py-20 bg-[#F3EDE2]/50 border-b border-[#14213D]/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-12 lg:grid-cols-2">
          <div className="space-y-6">
            <div className="flex items-end justify-between">
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
                  Student Voices
                </div>
                <h2 className="font-editorial text-3xl font-bold text-[#14213D]">Feedback & Testimonials</h2>
              </div>
              <Link to="/testimonials" className="text-sm font-semibold text-[#14213D] hover:text-[#8A6A16]">
                Read More →
              </Link>
            </div>
            <div className="space-y-4">
              {testimonials.map((t) => (
                <div key={t.id} className="rounded-xl border border-[#14213D]/12 bg-white p-5">
                  <MessageSquareQuote className="h-5 w-5 text-[#C59B27] mb-2" />
                  <p className="text-sm leading-relaxed text-[#14213D]">“{t.quote}”</p>
                  <div className="mt-3 text-xs text-[#64748B]">
                    <span className="font-semibold text-[#14213D]">{t.name}</span> ({t.batch_label}) • {t.course_name}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-end justify-between">
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
                  Beyond the Syllabus
                </div>
                <h2 className="font-editorial text-3xl font-bold text-[#14213D]">Recent Academic Initiatives</h2>
              </div>
              <Link to="/initiatives" className="text-sm font-semibold text-[#14213D] hover:text-[#8A6A16]">
                All Initiatives →
              </Link>
            </div>
            <div className="space-y-4">
              {initiatives.map((init) => (
                <div key={init.id} className="rounded-xl border border-[#14213D]/12 bg-white p-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#8A6A16] mb-1">
                    <span>{init.category}</span>
                    <span>{init.period}</span>
                  </div>
                  <h3 className="font-editorial text-xl font-bold text-[#14213D]">{init.title}</h3>
                  <p className="mt-1 text-sm text-[#475569]">{init.description}</p>
                  <div className="mt-2 text-xs font-medium text-emerald-800">Outcome: {init.outcome}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. PORTAL CTA */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#14213D] p-8 sm:p-12 text-[#FAF7F2] shadow-xl">
            <div className="grid gap-8 lg:grid-cols-12 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#DFC06B]">
                  Invite-Only Academic Community
                </div>
                <h2 className="font-editorial text-3xl font-bold text-white sm:text-4xl">
                  Connect Across Batches, Research & Mentorship
                </h2>
                <p className="text-sm leading-relaxed text-slate-300 max-w-xl">
                  Current students can upload presentations and collaborate; alumni can update their career journeys and mentor younger batches—all managed from the Faculty Admin Dashboard.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    to="/portal"
                    className="rounded-lg bg-[#C59B27] px-5 py-2.5 text-sm font-semibold text-[#0C1528] hover:bg-[#DFC06B]"
                  >
                    Open Portal / Admin Dashboard
                  </Link>
                  <Link
                    to="/archive"
                    className="rounded-lg border border-white/25 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                  >
                    Search Living Archive
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                {[
                  { icon: BookOpen, label: 'Classrooms & Notes', to: '/classrooms' },
                  { icon: PresentationIcon, label: 'Knowledge Hub', to: '/presentations' },
                  { icon: Users, label: 'Student Connect', to: '/connect' },
                  { icon: Layers, label: 'Living Archive', to: '/archive' },
                  { icon: Compass, label: 'Research & Papers', to: '/research' },
                  { icon: Award, label: 'Impact Dashboard', to: '/impact' },
                ].map((card) => (
                  <Link
                    key={card.label}
                    to={card.to}
                    className="flex items-center gap-2.5 rounded-xl border border-white/12 bg-white/5 p-3.5 text-xs font-semibold text-white transition-colors hover:bg-white/10"
                  >
                    <card.icon className="h-4 w-4 text-[#DFC06B]" />
                    <span>{card.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
