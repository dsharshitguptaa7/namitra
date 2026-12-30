import { BookOpen, FileText, PlayCircle, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, type Course } from '../api/client';
import { MathFormula } from '../components/MathFormula';

const RESOURCE_FILTERS = [
  { key: 'all', label: 'All Resources' },
  { key: 'notes', label: 'Lecture Notes' },
  { key: 'recorded_lecture', label: 'Recorded Lectures' },
  { key: 'activity', label: 'Activities' },
  { key: 'assignment', label: 'Assignments' },
] as const;

export function ClassroomsPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCourseId, setActiveCourseId] = useState<number | 'all'>('all');
  const [resourceFilter, setResourceFilter] = useState<string>('all');

  useEffect(() => {
    apiRequest<Course[]>('/api/public/courses')
      .then((res) => setCourses(res))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const visibleCourses =
    activeCourseId === 'all' ? courses : courses.filter((c) => c.id === activeCourseId);

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-3 border-b border-[#14213D]/10 pb-8">
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
          Teaching &amp; Courses • 04 My Classrooms
        </div>
        <h1 className="font-editorial text-4xl font-bold text-[#14213D] sm:text-5xl">
          Physical & Virtual Classrooms
        </h1>
        <p className="text-base text-[#475569] max-w-2xl">
          Subject-wise lecture notes, recorded sessions, mathematical proofs, and classroom activities across Cryptography & Mathematics.
        </p>

        {/* Subject & Resource Filters */}
        <div className="flex flex-wrap gap-2 pt-3">
          <button
            type="button"
            onClick={() => setActiveCourseId('all')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
              activeCourseId === 'all'
                ? 'bg-[#14213D] text-[#DFC06B]'
                : 'border border-[#14213D]/15 bg-white text-[#14213D]'
            }`}
          >
            All Subjects
          </button>
          {courses.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveCourseId(c.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                activeCourseId === c.id
                  ? 'bg-[#14213D] text-[#DFC06B]'
                  : 'border border-[#14213D]/15 bg-white text-[#14213D]'
              }`}
            >
              {c.code}: {c.title}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {RESOURCE_FILTERS.map((rf) => (
            <button
              key={rf.key}
              type="button"
              onClick={() => setResourceFilter(rf.key)}
              className={`rounded-md px-3 py-1 text-xs font-medium ${
                resourceFilter === rf.key
                  ? 'bg-[#C59B27]/20 text-[#8A6A16] border border-[#C59B27]/40'
                  : 'bg-[#F3EDE2]/60 text-[#475569]'
              }`}
            >
              {rf.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#64748B]">Loading classroom resources...</div>
      ) : visibleCourses.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#64748B]">No classrooms published yet.</div>
      ) : (
        <div className="space-y-10">
          {visibleCourses.map((course) => {
            const resources =
              resourceFilter === 'all'
                ? course.resources
                : course.resources.filter((r) => r.resource_type === resourceFilter);

            return (
              <section
                key={course.id}
                className="rounded-2xl border border-[#14213D]/12 bg-white p-6 sm:p-8 shadow-sm space-y-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#14213D]/8 pb-4">
                  <div>
                    <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8A6A16]">
                      <BookOpen className="h-3.5 w-3.5" />
                      {course.code} • {course.level}
                    </div>
                    <h2 className="font-editorial text-2xl font-bold text-[#14213D] sm:text-3xl">
                      {course.title}
                    </h2>
                    <p className="mt-1 text-sm text-[#475569]">{course.description}</p>
                  </div>
                </div>

                {resources.length === 0 ? (
                  <p className="text-xs italic text-[#64748B]">No resources match this filter yet.</p>
                ) : (
                  <div className="grid gap-5 md:grid-cols-2">
                    {resources.map((res) => (
                      <div
                        key={res.id}
                        className="rounded-xl border border-[#14213D]/10 bg-[#FAF7F2] p-5 space-y-3"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#8A6A16] uppercase tracking-wider">
                            {res.resource_type === 'recorded_lecture' ? (
                              <PlayCircle className="h-3.5 w-3.5" />
                            ) : res.resource_type === 'activity' ? (
                              <Sparkles className="h-3.5 w-3.5" />
                            ) : (
                              <FileText className="h-3.5 w-3.5" />
                            )}
                            {res.resource_type.replace('_', ' ')}
                          </span>
                          {res.batch_label && (
                            <span className="text-[#64748B]">Batch {res.batch_label}</span>
                          )}
                        </div>

                        <h3 className="font-editorial text-xl font-bold text-[#14213D]">{res.title}</h3>
                        <p className="text-sm text-[#475569]">{res.description}</p>

                        {res.formula && (
                          <div className="rounded-lg bg-white px-3.5 py-2.5 text-sm text-[#14213D] border border-[#14213D]/8 overflow-x-auto">
                            <MathFormula tex={res.formula} />
                          </div>
                        )}

                        {res.video_url && (
                          <div className="aspect-video overflow-hidden rounded-lg border border-[#14213D]/10 bg-black">
                            <iframe
                              src={res.video_url}
                              title={res.title}
                              className="h-full w-full"
                              allowFullScreen
                            />
                          </div>
                        )}

                        {res.file_url && (
                          <a
                            href={res.file_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block text-xs font-semibold text-[#14213D] underline hover:text-[#8A6A16]"
                          >
                            Open Resource PDF →
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
