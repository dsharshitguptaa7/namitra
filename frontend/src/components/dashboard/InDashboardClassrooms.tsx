import { BookOpen, FileText, PlayCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, type Course } from '../../api/client';
import { CryptoLoader } from '../CryptoLoader';
import { MathFormula } from '../MathFormula';

export function InDashboardClassrooms() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<Course[]>('/api/community/my-courses')
      .then(setCourses)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <CryptoLoader
        label="Decrypting Classroom Notes..."
        sublabel="Course Key • Syllabus & Assignments"
      />
    );
  }

  if (courses.length === 0) {
    return (
      <div className="rounded-2xl border border-[#14213D]/12 bg-white p-10 text-center space-y-2">
        <BookOpen className="mx-auto h-8 w-8 text-[#C59B27]" />
        <div className="font-editorial text-2xl font-bold text-[#14213D]">No Classes Assigned Yet</div>
        <p className="text-sm text-[#64748B] max-w-md mx-auto">
          Once Prof. Namita Tiwari adds you to a course, your lecture notes, recorded lectures, and assignments will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {courses.map((course) => (
        <div key={course.id} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-xs space-y-4">
          <div className="border-b border-[#14213D]/8 pb-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8A6A16]">
              <BookOpen className="h-3.5 w-3.5" /> {course.code} • {course.level}
            </div>
            <h2 className="font-editorial text-2xl font-bold text-[#14213D]">{course.title}</h2>
            <p className="text-sm text-[#475569]">{course.description}</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {course.resources.map((res) => (
              <div key={res.id} className="rounded-xl border border-[#14213D]/10 bg-[#FAF7F2] p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8A6A16]">
                  {res.resource_type === 'recorded_lecture' ? (
                    <PlayCircle className="h-3.5 w-3.5" />
                  ) : (
                    <FileText className="h-3.5 w-3.5" />
                  )}
                  <span>{res.resource_type.replace('_', ' ')}</span>
                </div>
                <div className="font-editorial text-lg font-bold text-[#14213D]">{res.title}</div>
                <p className="text-xs text-[#475569]">{res.description}</p>
                {res.formula && (
                  <div className="rounded-lg bg-white px-3 py-2 text-xs border border-[#14213D]/8 overflow-x-auto">
                    <MathFormula tex={res.formula} />
                  </div>
                )}
                {res.file_url && (
                  <a href={res.file_url} target="_blank" rel="noreferrer" className="inline-block text-xs font-semibold text-[#14213D] underline">
                    Open Notes PDF →
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
