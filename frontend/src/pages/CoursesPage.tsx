import { CheckCircle2, GraduationCap, Layers } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, type Course } from '../api/client';

export function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<Course[]>('/api/public/courses')
      .then(setCourses)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-3 border-b border-[#14213D]/10 pb-8">
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
          Teaching &amp; Courses • 05 Courses Designed &amp; Offered
        </div>
        <h1 className="font-editorial text-4xl font-bold text-[#14213D] sm:text-5xl">
          Original Syllabi, Outcomes & Modules
        </h1>
        <p className="text-base text-[#475569] max-w-2xl">
          Courses conceptualized and taught by Prof. Namita Tiwari—bridging pure mathematical rigor with cryptographic engineering.
        </p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#64748B]">Loading courses...</div>
      ) : (
        <div className="space-y-8">
          {courses.map((course) => (
            <article
              key={course.id}
              className="rounded-2xl border border-[#14213D]/12 bg-white p-6 sm:p-8 shadow-sm space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#14213D]/8 pb-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8A6A16]">
                    <GraduationCap className="h-4 w-4" />
                    {course.code} • {course.level} {course.semester ? `(${course.semester})` : ''}
                  </div>
                  <h2 className="font-editorial text-3xl font-bold text-[#14213D]">{course.title}</h2>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#475569]">{course.description}</p>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-xl bg-[#FAF7F2] p-5 space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#14213D]">
                    Course Objectives
                  </div>
                  <ul className="space-y-2">
                    {course.objectives.map((obj) => (
                      <li key={obj} className="flex items-start gap-2 text-sm text-[#475569]">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C59B27] mt-0.5" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl bg-[#FAF7F2] p-5 space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#14213D]">
                    Student Learning Outcomes
                  </div>
                  <ul className="space-y-2">
                    {course.outcomes.map((out) => (
                      <li key={out} className="flex items-start gap-2 text-sm text-[#475569]">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
                        <span>{out}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {course.syllabus_modules.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8A6A16]">
                    <Layers className="h-3.5 w-3.5" />
                    Syllabus Modules
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {course.syllabus_modules.map((mod, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-[#14213D]/10 px-4 py-3 text-sm"
                      >
                        <div className="text-xs font-bold text-[#8A6A16]">{mod.module}</div>
                        <div className="font-medium text-[#14213D]">{mod.topic}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
