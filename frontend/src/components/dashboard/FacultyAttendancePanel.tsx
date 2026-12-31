import { CalendarCheck2, Check, Download, Play, QrCode, Square, Trash2, Users, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState, type FormEvent } from 'react';
import { API_BASE, apiRequest, type Batch, type Course } from '../../api/client';

interface AttendanceSessionRow {
  id: number;
  course_id: number;
  title: string;
  session_date: string;
  is_active: boolean;
  present_count: number;
  enrolled_count: number;
  live_code: string;
  seconds_remaining: number;
  qr_url: string;
}

interface RosterRow {
  student_id: number;
  full_name: string;
  email: string;
  status: 'present' | 'absent';
  marked_by: string;
}

export function FacultyAttendancePanel({
  courses,
  batches,
  onNotify,
  onBusy,
}: {
  courses: Course[];
  batches: Batch[];
  onNotify: (msg: string) => void;
  onBusy: (label: string | null) => void;
}) {
  const [courseId, setCourseId] = useState<number>(courses[0]?.id ?? 0);
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState(5);
  const [mode, setMode] = useState<'live' | 'manual'>('live');
  const [sessions, setSessions] = useState<AttendanceSessionRow[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [roster, setRoster] = useState<RosterRow[]>([]);
  const [liveSession, setLiveSession] = useState<AttendanceSessionRow | null>(null);

  const batchNameFor = (batchId?: number | null) => {
    const b = batches.find((bat) => bat.id === batchId);
    return b ? `${b.label}${b.program ? ` • ${b.program}` : ''}` : 'General';
  };

  const loadSessions = async (cid: number) => {
    if (!cid) return;
    const rows = await apiRequest<AttendanceSessionRow[]>(`/api/attendance/courses/${cid}/sessions`);
    setSessions(rows);
    const active = rows.find((r) => r.is_active) ?? null;
    setLiveSession(active);
    if (active && !selectedSessionId) {
      setSelectedSessionId(active.id);
    }
  };

  const loadRoster = async (sid: number) => {
    const data = await apiRequest<{ session: AttendanceSessionRow; roster: RosterRow[] }>(
      `/api/attendance/sessions/${sid}/roster`,
    );
    setRoster(data.roster);
    if (data.session.is_active) {
      setLiveSession((prev) => (prev && prev.id === sid ? { ...prev, ...data.session } : data.session));
    } else if (liveSession?.id === sid) {
      setLiveSession(null);
    }
  };

  useEffect(() => {
    if (courses.length > 0 && !courseId) {
      setCourseId(courses[0].id);
    }
  }, [courses, courseId]);

  useEffect(() => {
    if (courseId) {
      setSelectedSessionId(null);
      setRoster([]);
      loadSessions(courseId).catch(console.error);
    }
  }, [courseId]);

  useEffect(() => {
    if (selectedSessionId) {
      loadRoster(selectedSessionId).catch(console.error);
    }
  }, [selectedSessionId]);

  // Poll live rotating code & headcount every 4s while a live session is active
  useEffect(() => {
    if (!liveSession?.is_active) return;
    const id = window.setInterval(() => {
      loadRoster(liveSession.id).catch(console.error);
      loadSessions(courseId).catch(console.error);
    }, 4000);
    return () => window.clearInterval(id);
  }, [liveSession?.id, liveSession?.is_active, courseId]);

  const startSession = async (e: FormEvent) => {
    e.preventDefault();
    if (!courseId) return;
    onBusy(mode === 'live' ? 'Starting Live Cryptographic Session...' : 'Creating Manual Sheet...');
    try {
      const created = await apiRequest<{ id: number }>('/api/attendance/sessions', {
        method: 'POST',
        body: JSON.stringify({
          course_id: courseId,
          title,
          duration_minutes: duration,
          mode,
        }),
      });
      setTitle('');
      await loadSessions(courseId);
      setSelectedSessionId(created.id);
      await loadRoster(created.id);
      onNotify(mode === 'live' ? 'Live QR & Rotating Code session started!' : 'Manual attendance sheet created!');
    } finally {
      onBusy(null);
    }
  };

  const toggleStudent = async (studentId: number, nextStatus: 'present' | 'absent') => {
    if (!selectedSessionId) return;
    await apiRequest(`/api/attendance/sessions/${selectedSessionId}/mark`, {
      method: 'PATCH',
      body: JSON.stringify({ student_id: studentId, status: nextStatus }),
    });
    await loadRoster(selectedSessionId);
    await loadSessions(courseId);
  };

  const closeLive = async (sid: number) => {
    await apiRequest(`/api/attendance/sessions/${sid}/close`, { method: 'POST' });
    await loadSessions(courseId);
    await loadRoster(sid);
    onNotify('Attendance session closed.');
  };

  const exportExcel = async () => {
    if (!courseId) return;
    const token = localStorage.getItem('namitra_token');
    const res = await fetch(`${API_BASE}/api/attendance/courses/${courseId}/export.xlsx`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return onNotify('Could not export attendance sheet');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-course-${courseId}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (courses.length === 0) {
    return (
      <div className="rounded-2xl border border-[#14213D]/12 bg-white p-8 text-center text-sm text-[#64748B]">
        Create a course in <strong>Academics CMS</strong> first to take attendance.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Course Selector + Export */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#14213D]/12 bg-white p-5">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-bold uppercase tracking-wider text-[#8A6A16]">Course:</label>
          <select
            value={courseId}
            onChange={(e) => setCourseId(Number(e.target.value))}
            className="w-full sm:w-auto sm:min-w-[280px] rounded-xl border border-[#14213D]/20 bg-[#FAF7F2] px-3 py-2 text-sm font-semibold text-[#14213D]"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code}: {c.title} ({batchNameFor(c.batch_id)})
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={exportExcel}
          className="inline-flex items-center gap-2 rounded-xl border border-[#14213D]/20 bg-[#FAF7F2] px-4 py-2 text-xs font-semibold text-[#14213D] hover:border-[#C59B27]"
        >
          <Download className="h-3.5 w-3.5" /> Export Register (.xlsx)
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Start Attendance Form */}
        <form onSubmit={startSession} className="lg:col-span-5 rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
          <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Take Attendance</h2>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('live')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition ${
                mode === 'live'
                  ? 'bg-[#14213D] text-[#DFC06B]'
                  : 'border border-[#14213D]/15 bg-[#FAF7F2] text-[#14213D]'
              }`}
            >
              <QrCode className="h-3.5 w-3.5" /> Smart Live QR
            </button>
            <button
              type="button"
              onClick={() => setMode('manual')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition ${
                mode === 'manual'
                  ? 'bg-[#14213D] text-[#DFC06B]'
                  : 'border border-[#14213D]/15 bg-[#FAF7F2] text-[#14213D]'
              }`}
            >
              <Users className="h-3.5 w-3.5" /> Manual Sheet
            </button>
          </div>

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Session Title (e.g. Lecture 14 • ECC)"
            className="w-full rounded-xl border border-[#14213D]/20 px-3 py-2 text-sm"
          />

          {mode === 'live' && (
            <div>
              <label className="block text-xs font-semibold text-[#14213D] mb-1">Active Duration</label>
              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full rounded-xl border border-[#14213D]/20 px-3 py-2 text-sm"
              >
                <option value={2}>2 Minutes</option>
                <option value={5}>5 Minutes</option>
                <option value={10}>10 Minutes</option>
                <option value={15}>15 Minutes</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#14213D] px-5 py-2.5 text-xs font-semibold text-[#DFC06B] hover:bg-[#0C1528]"
          >
            <Play className="h-3.5 w-3.5" />
            {mode === 'live' ? 'Start Live Rotating Session' : 'Open Manual Attendance Sheet'}
          </button>
        </form>

        {/* Live Projector Card OR Sessions List */}
        <div className="lg:col-span-7 space-y-4">
          {liveSession && liveSession.is_active && (
            <div className="rounded-2xl border border-[#C59B27]/50 bg-[#0C1528] p-6 text-[#FAF7F2] shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#DFC06B]">
                    Live Cryptographic Attendance • Rotates every 20s
                  </div>
                  <h3 className="font-editorial text-2xl font-bold text-white">{liveSession.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => closeLive(liveSession.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  <Square className="h-3 w-3" /> Close Session
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="rounded-xl bg-white p-3 shadow-md">
                  <QRCodeSVG value={liveSession.qr_url} size={136} fgColor="#14213D" />
                </div>
                <div className="space-y-2 text-center sm:text-left">
                  <div className="text-xs font-mono uppercase tracking-wider text-slate-300">
                    Current 6-Digit Code
                  </div>
                  <div className="font-mono text-4xl sm:text-5xl font-bold tracking-[0.22em] text-[#DFC06B]">
                    {liveSession.live_code}
                  </div>
                  <div className="text-xs font-mono text-emerald-300">
                    Refreshes in {liveSession.seconds_remaining}s • Marked: {liveSession.present_count} / {liveSession.enrolled_count}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Session History */}
          <div className="rounded-2xl border border-[#14213D]/12 bg-white p-5 space-y-3">
            <h3 className="font-editorial text-xl font-bold text-[#14213D]">
              Attendance Sessions ({sessions.length})
            </h3>
            {sessions.length === 0 ? (
              <p className="text-xs text-[#64748B]">No sessions recorded for this course yet.</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs transition cursor-pointer ${
                      selectedSessionId === s.id
                        ? 'border border-[#C59B27] bg-[#F3EDE2]'
                        : 'bg-[#FAF7F2] hover:bg-[#F3EDE2]/60'
                    }`}
                    onClick={() => setSelectedSessionId(s.id)}
                  >
                    <div>
                      <div className="font-semibold text-[#14213D]">{s.title}</div>
                      <div className="text-[11px] text-[#64748B]">
                        {s.session_date} • Present: {s.present_count} / {s.enrolled_count}
                        {s.is_active ? ' • LIVE' : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        await apiRequest(`/api/attendance/sessions/${s.id}`, { method: 'DELETE' });
                        if (selectedSessionId === s.id) {
                          setSelectedSessionId(null);
                          setRoster([]);
                        }
                        await loadSessions(courseId);
                        onNotify('Session deleted.');
                      }}
                      className="text-red-600 p-1 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Roster / Manual Override */}
      {selectedSessionId && (
        <div className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarCheck2 className="h-5 w-5 text-[#C59B27]" />
              <h3 className="font-editorial text-2xl font-bold text-[#14213D]">
                Manual Attendance &amp; Live Roster ({roster.filter((r) => r.status === 'present').length} / {roster.length} Present)
              </h3>
            </div>
          </div>

          {roster.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              No students enrolled in this course yet. Enroll students in <strong>Members &amp; Promotion</strong>.
            </p>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {roster.map((st) => {
                const isPresent = st.status === 'present';
                return (
                  <div
                    key={st.student_id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#14213D]/10 bg-[#FAF7F2] px-4 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[#14213D]">{st.full_name}</div>
                      <div className="truncate text-[11px] text-[#64748B]">
                        {st.email} {st.marked_by ? `• via ${st.marked_by}` : ''}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleStudent(st.student_id, 'present')}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                          isPresent
                            ? 'bg-emerald-700 text-white'
                            : 'border border-[#14213D]/15 bg-white text-[#14213D] hover:bg-emerald-50'
                        }`}
                      >
                        <Check className="h-3 w-3" /> Present
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleStudent(st.student_id, 'absent')}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                          !isPresent
                            ? 'bg-red-600 text-white'
                            : 'border border-[#14213D]/15 bg-white text-[#14213D] hover:bg-red-50'
                        }`}
                      >
                        <X className="h-3 w-3" /> Absent
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
