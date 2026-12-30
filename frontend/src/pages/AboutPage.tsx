import {
  Award,
  BookOpen,
  Briefcase,
  Building2,
  ExternalLink,
  GraduationCap,
  Mail,
  Mic,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, type FacultyProfile } from '../api/client';
import { CipherWheel, CryptoLoader } from '../components/CryptoLoader';

type CvTab = 'overview' | 'experience' | 'phd' | 'engagement';

export function AboutPage() {
  const [profile, setProfile] = useState<FacultyProfile | null>(null);
  const [tab, setTab] = useState<CvTab>('overview');

  useEffect(() => {
    apiRequest<FacultyProfile>('/api/public/profile').then(setProfile).catch(console.error);
  }, []);

  if (!profile) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20">
        <CryptoLoader label="Decrypting Faculty Profile..." sublabel="Curriculum Vitae • Academic Credentials" />
      </div>
    );
  }

  const cv = profile.cv_data ?? {};
  const ids = profile.academic_ids ?? {};

  const academicLinks = [
    ids.orcid ? { label: `ORCID: ${ids.orcid}`, href: `https://orcid.org/${ids.orcid}` } : null,
    ids.scopus ? { label: `Scopus: ${ids.scopus}`, href: `https://www.scopus.com/authid/detail.uri?authorId=${ids.scopus}` } : null,
    ids.google_scholar ? { label: `Google Scholar`, href: `https://scholar.google.com/citations?user=${ids.google_scholar}` } : null,
    ids.wos ? { label: `WoS: ${ids.wos}`, href: `https://www.webofscience.com/wos/author/record/${ids.wos}` } : null,
    ids.vidwan ? { label: `Vidwan: ${ids.vidwan}`, href: `https://vidwan.inflibnet.ac.in/profile/${ids.vidwan}` } : null,
  ].filter(Boolean) as { label: string; href: string }[];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      {/* Executive Academic Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[#14213D]/15 bg-gradient-to-br from-[#14213D] via-[#1A2B4C] to-[#0C1528] p-6 sm:p-10 text-[#FAF7F2] shadow-xl">
        <div className="bg-lattice pointer-events-none absolute inset-0 opacity-25" />
        <div className="pointer-events-none absolute -right-12 -top-12 opacity-15">
          <CipherWheel size={220} tone="light" />
        </div>

        <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-2 border-[#C59B27] bg-[#0C1528] shadow-lg">
              <img
                src={profile.portrait_url || '/namita-portrait.jpg'}
                alt={profile.name}
                className="h-full w-full object-cover object-top scale-105"
              />
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#DFC06B]">
                Faculty &amp; Research • 01 My Faculty Profile
              </div>
              <h1 className="font-editorial text-3xl font-bold text-white sm:text-5xl">
                {profile.name}
              </h1>
              <p className="text-sm sm:text-base font-medium text-[#DFC06B]">{profile.title}</p>
              {profile.institution && (
                <div className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-300">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-[#C59B27]" />
                  <span>{profile.institution}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2 text-xs text-slate-200 md:items-end">
            {profile.email && (
              <a href={`mailto:${profile.email}`} className="inline-flex items-center gap-1.5 hover:text-[#DFC06B]">
                <Mail className="h-3.5 w-3.5 text-[#C59B27]" />
                {profile.email}
              </a>
            )}
            {profile.phone && (
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-[#C59B27]" />
                {profile.phone}
              </span>
            )}
          </div>
        </div>

        <p className="relative z-10 mt-6 max-w-4xl text-sm sm:text-base leading-relaxed text-slate-200">
          {profile.short_bio}
        </p>

        {/* Academic IDs */}
        {academicLinks.length > 0 && (
          <div className="relative z-10 mt-6 flex flex-wrap gap-2">
            {academicLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#C59B27]/40 bg-white/8 px-3 py-1 text-[11px] font-mono text-[#DFC06B] transition hover:bg-[#C59B27] hover:text-[#0C1528]"
              >
                <span>{item.label}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            ))}
          </div>
        )}
      </section>

      {/* At a Glance Metrics */}
      {cv.at_a_glance && cv.at_a_glance.length > 0 && (
        <section className="space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {cv.at_a_glance.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-[#14213D]/12 bg-white p-4 shadow-xs"
              >
                <div className="font-editorial text-2xl sm:text-3xl font-bold text-[#14213D]">
                  {stat.value}
                </div>
                <div className="text-xs font-bold text-[#8A6A16] mt-0.5">{stat.label}</div>
                <div className="text-[11px] text-[#64748B] mt-0.5">{stat.detail}</div>
              </div>
            ))}
          </div>

          {cv.key_roles && cv.key_roles.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {cv.key_roles.map((r) => (
                <span
                  key={r}
                  className="rounded-full border border-[#C59B27]/35 bg-[#F3EDE2] px-3.5 py-1 text-xs font-semibold text-[#14213D]"
                >
                  {r}
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {/* CV Section Navigation Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-[#14213D]/12 bg-white p-2 shadow-xs">
        {[
          { key: 'overview', label: 'Qualifications, Skills & Philosophy' },
          { key: 'experience', label: 'Experience & Admin Roles' },
          { key: 'phd', label: `Ph.D. Supervision (${cv.phd_scholars?.length ?? 0})` },
          { key: 'engagement', label: 'Talks, Events, MOOCs & Memberships' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as CvTab)}
            className={`flex-1 sm:flex-none rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              tab === t.key
                ? 'bg-[#14213D] text-[#DFC06B] shadow-sm'
                : 'text-[#475569] hover:bg-[#FAF7F2] hover:text-[#14213D]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW, QUALIFICATIONS & SKILLS */}
      {tab === 'overview' && (
        <div className="space-y-8">
          <section className="rounded-2xl border border-[#14213D]/12 bg-white p-6 sm:p-8 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8A6A16]">
              <Sparkles className="h-4 w-4" />
              Teaching Philosophy
            </div>
            <p className="font-editorial text-2xl italic leading-relaxed text-[#14213D]">
              “{profile.philosophy}”
            </p>
            {profile.hindi_motto && <p className="text-sm text-[#64748B]">“{profile.hindi_motto}”</p>}
          </section>

          {/* Education & Qualifying Exams */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="lg:col-span-7 rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2 font-editorial text-2xl font-bold text-[#14213D]">
                <GraduationCap className="h-5 w-5 text-[#C59B27]" />
                Academic Qualifications
              </div>
              {cv.education && cv.education.length > 0 ? (
                <div className="space-y-4">
                  {cv.education.map((ed) => (
                    <div key={`${ed.degree}-${ed.year}`} className="rounded-xl border border-[#14213D]/10 bg-[#FAF7F2] p-4 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-semibold text-[#14213D] text-sm">
                          {ed.degree} — {ed.specialisation}
                        </div>
                        <span className="rounded-full bg-[#14213D] px-2.5 py-0.5 text-[11px] font-mono text-[#DFC06B]">
                          {ed.year}
                        </span>
                      </div>
                      <div className="text-xs text-[#475569]">{ed.institution}</div>
                      {ed.thesis && (
                        <div className="mt-2 border-t border-[#14213D]/10 pt-2 text-xs text-[#475569] space-y-1">
                          <div><span className="font-semibold text-[#14213D]">Thesis:</span> “{ed.thesis}”</div>
                          {ed.supervisor && <div><span className="font-semibold text-[#14213D]">Supervisor:</span> {ed.supervisor}</div>}
                          {ed.outcome && <div className="text-emerald-800">{ed.outcome}</div>}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {profile.qualifications.map((q) => (
                    <li key={q} className="text-sm text-[#475569]">• {q}</li>
                  ))}
                </ul>
              )}
            </section>

            <section className="lg:col-span-5 space-y-6">
              {cv.qualifying_exams && cv.qualifying_exams.length > 0 && (
                <div className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-3">
                  <div className="flex items-center gap-2 font-editorial text-2xl font-bold text-[#14213D]">
                    <Award className="h-5 w-5 text-[#C59B27]" />
                    National Qualifying Exams
                  </div>
                  <div className="space-y-2.5">
                    {cv.qualifying_exams.map((ex) => (
                      <div key={ex.exam} className="rounded-xl bg-[#FAF7F2] p-3.5 border border-[#14213D]/8">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-[#14213D]">{ex.exam}</span>
                          <span className="rounded-full bg-[#C59B27]/20 px-2.5 py-0.5 text-xs font-bold text-[#8A6A16]">
                            {ex.result}
                          </span>
                        </div>
                        <div className="text-xs text-[#64748B] mt-1">
                          {ex.subject} • {ex.body} ({ex.year})
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-3">
                <div className="flex items-center gap-2 font-editorial text-2xl font-bold text-[#14213D]">
                  <BookOpen className="h-5 w-5 text-[#C59B27]" />
                  Research Areas
                </div>
                <ul className="space-y-2">
                  {profile.research_interests.map((interest) => (
                    <li key={interest} className="flex items-start gap-2 text-xs sm:text-sm text-[#475569]">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C59B27]" />
                      <span>{interest}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>

          {/* Skills Matrix */}
          {cv.skills && (
            <section className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-3">
                <h3 className="font-editorial text-2xl font-bold text-[#14213D]">Mathematics Expertise</h3>
                <div className="flex flex-wrap gap-2">
                  {(cv.skills.mathematics ?? []).map((s) => (
                    <span key={s} className="rounded-lg border border-[#14213D]/10 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#14213D]">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-3">
                <h3 className="font-editorial text-2xl font-bold text-[#14213D]">Computer Science &amp; Security</h3>
                <div className="flex flex-wrap gap-2">
                  {(cv.skills.computer_science ?? []).map((s) => (
                    <span key={s} className="rounded-lg border border-[#14213D]/10 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#14213D]">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Keywords */}
          {cv.keywords && cv.keywords.length > 0 && (
            <section className="rounded-2xl border border-[#14213D]/12 bg-[#F3EDE2]/60 p-6 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[#8A6A16]">
                Cryptographic &amp; Mathematical Keywords
              </div>
              <div className="flex flex-wrap gap-2">
                {cv.keywords.map((kw) => (
                  <span key={kw} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-[#14213D] border border-[#14213D]/10">
                    {kw}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: EXPERIENCE & ADMIN ROLES */}
      {tab === 'experience' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="lg:col-span-7 rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2 font-editorial text-2xl font-bold text-[#14213D]">
              <Briefcase className="h-5 w-5 text-[#C59B27]" />
              Professional Experience ({profile.years_experience})
            </div>
            <div className="space-y-3">
              {(cv.experience ?? []).map((exp, idx) => (
                <div key={idx} className="rounded-xl border border-[#14213D]/10 bg-[#FAF7F2] p-4 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[#14213D]">{exp.position}</span>
                    <span className="rounded-full bg-[#14213D]/10 px-2.5 py-0.5 text-[11px] font-mono text-[#14213D]">
                      {exp.period}
                    </span>
                  </div>
                  <div className="text-xs text-[#475569]">{exp.department}</div>
                  <div className="text-xs font-medium text-[#8A6A16]">{exp.institution}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="lg:col-span-5 rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2 font-editorial text-2xl font-bold text-[#14213D]">
              <ShieldCheck className="h-5 w-5 text-[#C59B27]" />
              Administrative Responsibilities
            </div>
            <div className="space-y-3">
              {(cv.admin_roles ?? []).map((ar, idx) => (
                <div key={idx} className="rounded-xl border border-[#14213D]/10 bg-[#FAF7F2] p-4 space-y-1">
                  <div className="font-semibold text-sm text-[#14213D]">{ar.role}</div>
                  <div className="flex items-center justify-between text-xs text-[#64748B]">
                    <span>{ar.institution}</span>
                    <span className="font-mono text-[#8A6A16]">{ar.period}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: PH.D. SUPERVISION */}
      {tab === 'phd' && (
        <section className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-editorial text-2xl font-bold text-[#14213D]">
              <Users className="h-5 w-5 text-[#C59B27]" />
              Doctoral Supervision — CSJM University, Kanpur
            </div>
            <span className="text-xs font-semibold text-[#8A6A16]">
              2 Awarded • 4 Ongoing • 7 Patents Filed with Scholars
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {(cv.phd_scholars ?? []).map((sc) => (
              <div key={sc.reg_no} className="rounded-xl border border-[#14213D]/10 bg-[#FAF7F2] p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-editorial text-xl font-bold text-[#14213D]">{sc.name}</div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      sc.status.toLowerCase().includes('awarded')
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {sc.status}
                  </span>
                </div>
                <div className="text-xs font-medium text-[#475569]">{sc.thesis}</div>
                <div className="flex flex-wrap gap-3 pt-1 text-[11px] font-mono text-[#64748B]">
                  <span>Reg: {sc.reg_no}</span>
                  {sc.orcid && (
                    <a
                      href={`https://orcid.org/${sc.orcid}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#8A6A16] hover:underline"
                    >
                      ORCID: {sc.orcid}
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: TALKS, EVENTS, MOOCS & MEMBERSHIPS */}
      {tab === 'engagement' && (
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <section className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-3">
              <div className="flex items-center gap-2 font-editorial text-2xl font-bold text-[#14213D]">
                <Mic className="h-5 w-5 text-[#C59B27]" />
                Invited Talks &amp; E-Content
              </div>
              <div className="space-y-2.5">
                {(cv.invited_talks ?? []).map((t, idx) => (
                  <div key={idx} className="rounded-xl bg-[#FAF7F2] p-3.5 text-xs space-y-1">
                    <div className="font-semibold text-[#14213D]">{t.title}</div>
                    <div className="text-[#64748B]">{t.venue} • {t.dates}</div>
                  </div>
                ))}
                {(cv.econtent ?? []).map((ec, idx) => (
                  <div key={`ec-${idx}`} className="rounded-xl border border-[#C59B27]/25 bg-[#FAF7F2] p-3.5 text-xs space-y-1">
                    <div className="text-[10px] font-bold uppercase text-[#8A6A16]">E-Content ({ec.year})</div>
                    <div className="font-semibold text-[#14213D]">{ec.title}</div>
                    <div className="text-[#64748B]">{ec.venue}</div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-3">
              <h3 className="font-editorial text-2xl font-bold text-[#14213D]">Conferences &amp; Workshops Organised</h3>
              <div className="space-y-2.5">
                {(cv.events_organised ?? []).map((ev, idx) => (
                  <div key={idx} className="rounded-xl bg-[#FAF7F2] p-3.5 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#8A6A16] uppercase">{ev.role}</span>
                      <span className="font-mono text-[#64748B]">{ev.dates}</span>
                    </div>
                    <div className="font-semibold text-[#14213D]">{ev.event}</div>
                    <div className="text-[#64748B]">{ev.venue}</div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <section className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-3">
              <h3 className="font-editorial text-2xl font-bold text-[#14213D]">Professional Memberships &amp; Editorial</h3>
              <div className="space-y-2">
                {(cv.memberships ?? []).map((m, idx) => (
                  <div key={idx} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF7F2] px-4 py-2.5 text-xs">
                    <div>
                      <div className="font-semibold text-[#14213D]">{m.society}</div>
                      <div className="text-[#64748B]">{m.type} • {m.member_no}</div>
                    </div>
                    <span className="font-mono text-[#8A6A16]">{m.validity}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-3">
              <h3 className="font-editorial text-2xl font-bold text-[#14213D]">MOOC Courses Completed (SWAYAM-NPTEL)</h3>
              <div className="space-y-2">
                {(cv.moocs ?? []).map((mc, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF7F2] px-4 py-2.5 text-xs">
                    <div>
                      <div className="font-semibold text-[#14213D]">{mc.course}</div>
                      <div className="text-[#64748B]">{mc.platform} • {mc.duration}</div>
                    </div>
                    <span className="font-mono text-[#8A6A16]">{mc.period}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
