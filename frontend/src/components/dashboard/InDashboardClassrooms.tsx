import { BookOpen, CalendarClock, CheckCircle2, FileText, Megaphone, Pin, PlayCircle, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, type Course } from '../../api/client';
import { CloudinaryUpload } from '../CloudinaryUpload';
import { CryptoLoader } from '../CryptoLoader';
import { MathFormula } from '../MathFormula';

interface StudentSubmission {
  id: number;
  resource_id: number;
  course_id: number;
  file_url: string;
  notes: string;
  status: string;
  grade: string;
  feedback: string;
}

interface CourseNotice {
  id: number;
  course_id: number;
  course_code: string;
  course_title: string;
  title: string;
  body: string;
  is_pinned: boolean;
  created_at: string | null;
}

export function InDashboardClassrooms() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [submissions, setSubmissions] = useState<StudentSubmission[]>([]);
  const [announcements, setAnnouncements] = useState<CourseNotice[]>([]);
  const [loading, setLoading] = useState(true);
  const [draftUrls, setDraftUrls] = useState<Record<number, string>>({});
  const [draftNotes, setDraftNotes] = useState<Record<number, string>>({});
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [msg, setMsg] = useState('');

  const loadData = async () => {
    const [courseRows, subRows, noticeRows] = await Promise.all([
      apiRequest<Course[]>('/api/community/my-courses'),
      apiRequest<StudentSubmission[]>('/api/community/my-submissions').catch(() => []),
      apiRequest<CourseNotice[]>('/api/community/my-announcements').catch(() => []),
    ]);
    setCourses(courseRows);
    setSubmissions(subRows);
    setAnnouncements(noticeRows);
  };

  useEffect(() => {
    loadData()
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSubmitAssignment = async (resourceId: number) => {
    const fileUrl = draftUrls[resourceId]?.trim();
    if (!fileUrl) return;
    setSubmittingId(resourceId);
    try {
      await apiRequest(`/api/community/assignments/${resourceId}/submit`, {
        method: 'POST',
        body: JSON.stringify({
          file_url: fileUrl,
          notes: draftNotes[resourceId] ?? '',
        }),
      });
      await loadData();
      setMsg('Assignment solution submitted!');
      window.setTimeout(() => setMsg(''), 3500);
    } finally {
      setSubmittingId(null);
    }
  };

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
      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      {courses.map((course) => {
        const courseNotices = announcements.filter((a) => a.course_id === course.id);
        return (
        <div key={course.id} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-xs space-y-4">
          <div className="border-b border-[#14213D]/8 pb-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8A6A16]">
              <BookOpen className="h-3.5 w-3.5" /> {course.code} • {course.level}
            </div>
            <h2 className="font-editorial text-2xl font-bold text-[#14213D]">{course.title}</h2>
            <p className="text-sm text-[#475569]">{course.description}</p>
          </div>

          {courseNotices.length > 0 && (
            <div className="space-y-2">
              {courseNotices.map((notice) => (
                <div
                  key={notice.id}
                  className="flex items-start gap-2.5 rounded-xl border border-[#C59B27]/35 bg-[#FAF7F2] px-4 py-3 text-xs"
                >
                  {notice.is_pinned ? (
                    <Pin className="h-4 w-4 shrink-0 text-[#8A6A16] mt-0.5" />
                  ) : (
                    <Megaphone className="h-4 w-4 shrink-0 text-[#8A6A16] mt-0.5" />
                  )}
                  <div>
                    <div className="font-bold text-[#14213D]">{notice.title}</div>
                    {notice.body && <p className="text-[#475569] mt-0.5">{notice.body}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {course.resources.map((res) => {
              const sub = submissions.find((s) => s.resource_id === res.id);
              const isAssignment = res.resource_type === 'assignment';

              return (
                <div key={res.id} className="rounded-xl border border-[#14213D]/10 bg-[#FAF7F2] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8A6A16]">
                      {res.resource_type === 'recorded_lecture' ? (
                        <PlayCircle className="h-3.5 w-3.5" />
                      ) : (
                        <FileText className="h-3.5 w-3.5" />
                      )}
                      <span>{res.resource_type.replace('_', ' ')}</span>
                    </div>
                    {isAssignment && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {res.due_date && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#14213D]/15 bg-white px-2.5 py-0.5 text-[11px] font-mono font-semibold text-[#14213D]">
                            <CalendarClock className="h-3 w-3 text-[#C59B27]" />
                            Due: {res.due_date}
                          </span>
                        )}
                        {sub && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              sub.status === 'reviewed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {sub.status === 'reviewed'
                              ? `Reviewed${sub.grade ? ` • ${sub.grade}` : ''}`
                              : 'Submitted'}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="font-editorial text-lg font-bold text-[#14213D]">{res.title}</div>
                  {res.description && <p className="text-xs text-[#475569]">{res.description}</p>}

                  {res.formula && (
                    <div className="rounded-lg bg-white px-3 py-2 text-xs border border-[#14213D]/8 overflow-x-auto">
                      <MathFormula tex={res.formula} />
                    </div>
                  )}
                  {res.file_url && (
                    <a
                      href={res.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-xs font-semibold text-[#14213D] underline"
                    >
                      Open {isAssignment ? 'Assignment' : 'Notes'} PDF →
                    </a>
                  )}

                  {isAssignment && (
                    <div className="border-t border-[#14213D]/10 pt-3 space-y-2.5">
                      {sub?.status === 'reviewed' && sub.feedback && (
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs text-emerald-900">
                          <span className="font-semibold">Faculty Feedback:</span> {sub.feedback}
                        </div>
                      )}
                      <CloudinaryUpload
                        folder="notes"
                        resourceType="raw"
                        accept=".pdf,.zip,.doc,.docx"
                        label={sub ? 'Resubmit Solution PDF' : 'Upload Solution PDF'}
                        onUploaded={(url) => setDraftUrls((p) => ({ ...p, [res.id]: url }))}
                      />
                      <input
                        value={draftNotes[res.id] ?? ''}
                        onChange={(e) => setDraftNotes((p) => ({ ...p, [res.id]: e.target.value }))}
                        placeholder="Optional note for Prof. Tiwari..."
                        className="w-full rounded-lg border border-[#14213D]/20 bg-white px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        disabled={!draftUrls[res.id] || submittingId === res.id}
                        onClick={() => handleSubmitAssignment(res.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#14213D] px-3.5 py-1.5 text-xs font-semibold text-[#DFC06B] disabled:opacity-40"
                      >
                        <Send className="h-3 w-3" />
                        {submittingId === res.id ? 'Submitting...' : sub ? 'Update Submission' : 'Submit Solution'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        );
      })}
    </div>
  );
}
