import { Award, BookOpen, GraduationCap, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, type FacultyProfile } from '../api/client';

export function AboutPage() {
  const [profile, setProfile] = useState<FacultyProfile | null>(null);

  useEffect(() => {
    apiRequest<FacultyProfile>('/api/public/profile').then(setProfile).catch(console.error);
  }, []);

  if (!profile) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-20 text-center text-sm text-[#64748B]">
        Loading Faculty Profile...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-12">
      <div className="space-y-4 border-b border-[#14213D]/10 pb-8">
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
          Section 01 • My Faculty Profile
        </div>
        <h1 className="font-editorial text-4xl font-bold text-[#14213D] sm:text-5xl">{profile.name}</h1>
        <p className="text-lg font-medium text-[#475569]">{profile.title}</p>
        <p className="text-base leading-relaxed text-[#475569] max-w-3xl">{profile.short_bio}</p>
      </div>

      <section className="rounded-2xl border border-[#14213D]/12 bg-white p-8 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8A6A16]">
          <Sparkles className="h-4 w-4" />
          Teaching Philosophy
        </div>
        <p className="font-editorial text-2xl italic leading-relaxed text-[#14213D]">“{profile.philosophy}”</p>
        {profile.hindi_motto && <p className="text-sm text-[#64748B]">“{profile.hindi_motto}”</p>}
      </section>

      <div className="grid gap-8 md:grid-cols-2">
        <section className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 font-editorial text-2xl font-bold text-[#14213D]">
            <GraduationCap className="h-5 w-5 text-[#C59B27]" />
            Academic Qualifications
          </div>
          <ul className="space-y-3">
            {profile.qualifications.map((q) => (
              <li key={q} className="flex items-start gap-2.5 text-sm text-[#475569]">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C59B27]" />
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 font-editorial text-2xl font-bold text-[#14213D]">
            <BookOpen className="h-5 w-5 text-[#C59B27]" />
            Research Interests
          </div>
          <div className="flex flex-wrap gap-2">
            {profile.research_interests.map((interest) => (
              <span
                key={interest}
                className="rounded-lg border border-[#14213D]/12 bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#14213D]"
              >
                {interest}
              </span>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-[#14213D]/12 bg-[#F3EDE2]/60 p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 font-editorial text-2xl font-bold text-[#14213D]">
          <Award className="h-5 w-5 text-[#C59B27]" />
          Key Milestones & Achievements
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {profile.achievements.map((ach) => (
            <div key={ach} className="rounded-xl bg-white p-4 text-sm font-medium text-[#14213D] border border-[#14213D]/8">
              {ach}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
