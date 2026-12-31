import { CalendarCheck2, CheckCircle2, KeyRound, ShieldAlert } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest } from '../../api/client';
import { CryptoLoader } from '../CryptoLoader';

interface AttendanceSummaryRow {
  course_id: number;
  course_code: string;
  course_title: string;
  present_count: number;
  total_sessions: number;
  percentage: number;
  active_session: {
    id: number;
    title: string;
    expires_at: string | null;
    already_marked: boolean;
  } | null;
}

function getOrCreateDeviceId(): string {
  const key = 'namitra_device_id';
  let id = localStorage.getItem(key);
  if (!id) {
    id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
    localStorage.setItem(key, id);
  }
  return id;
}

export function StudentAttendancePanel({
  initialSessionId,
  initialCode,
}: {
  initialSessionId?: number | null;
  initialCode?: string | null;
}) {
  const [rows, setRows] = useState<AttendanceSummaryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [codeBySession, setCodeBySession] = useState<Record<number, string>>({});
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadSummary = async () => {
    const data = await apiRequest<AttendanceSummaryRow[]>('/api/attendance/my-summary');
    setRows(data);
  };

  useEffect(() => {
    if (initialSessionId && initialCode) {
      setCodeBySession((p) => ({ ...p, [initialSessionId]: initialCode }));
    }
    loadSummary()
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [initialSessionId, initialCode]);

  const markPresent = async (e: FormEvent, sessionId: number) => {
    e.preventDefault();
    const code = (codeBySession[sessionId] ?? '').trim();
    if (!code) return;
    setSubmittingId(sessionId);
    setErr('');
    setMsg('');
    try {
      await apiRequest('/api/attendance/mark', {
        method: 'POST',
        body: JSON.stringify({
          session_id: sessionId,
          code,
          device_id: getOrCreateDeviceId(),
        }),
      });
      await loadSummary();
      setMsg('Attendance marked Present!');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Failed to mark attendance');
    } finally {
      setSubmittingId(null);
    }
  };

  if (loading) {
    return <CryptoLoader label="Loading Attendance Summary..." sublabel="Course Records • Live Sessions" />;
  }

  const activeItems = rows.filter((r) => r.active_session && !r.active_session.already_marked);

  return (
    <div className="space-y-6">
      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* Live Check-in Cards */}
      {activeItems.map((item) => {
        const s = item.active_session!;
        return (
          <form
            key={s.id}
            onSubmit={(e) => markPresent(e, s.id)}
            className="rounded-2xl border-2 border-[#C59B27] bg-[#0C1528] p-6 text-[#FAF7F2] shadow-lg space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#DFC06B]">
                  <KeyRound className="h-3.5 w-3.5" /> Live Attendance Open
                </div>
                <h2 className="font-editorial text-2xl font-bold text-white">
                  {item.course_code}: {s.title}
                </h2>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                required
                maxLength={6}
                value={codeBySession[s.id] ?? ''}
                onChange={(e) => setCodeBySession((p) => ({ ...p, [s.id]: e.target.value }))}
                placeholder="Enter 6-digit code shown on screen"
                className="flex-1 rounded-xl border border-white/20 bg-[#14213D] px-4 py-2.5 font-mono text-base tracking-[0.25em] text-[#DFC06B] placeholder:tracking-normal placeholder:text-xs placeholder:text-slate-400"
              />
              <button
                type="submit"
                disabled={submittingId === s.id}
                className="inline-flex items-center justify-center rounded-xl bg-[#C59B27] px-6 py-2.5 text-xs font-bold text-[#0C1528] hover:bg-[#DFC06B] disabled:opacity-60"
              >
                {submittingId === s.id ? <CryptoLoader variant="inline" label="Verifying..." /> : 'Mark Present'}
              </button>
            </div>
          </form>
        );
      })}

      {/* Course-wise Attendance Summary */}
      {rows.length === 0 ? (
        <div className="rounded-2xl border border-[#14213D]/12 bg-white p-10 text-center space-y-2">
          <CalendarCheck2 className="mx-auto h-8 w-8 text-[#C59B27]" />
          <div className="font-editorial text-2xl font-bold text-[#14213D]">No Enrolled Courses Yet</div>
          <p className="text-sm text-[#64748B]">
            Once Prof. Namita Tiwari adds you to a course, your attendance record will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((r) => {
            const healthy = r.total_sessions === 0 || r.percentage >= 75;
            return (
              <div key={r.course_id} className="rounded-2xl border border-[#14213D]/12 bg-white p-5 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[#8A6A16]">{r.course_code}</div>
                    <h3 className="font-editorial text-xl font-bold text-[#14213D]">{r.course_title}</h3>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      healthy ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {r.percentage}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#14213D]/10">
                  <div
                    className={`h-full rounded-full ${healthy ? 'bg-emerald-600' : 'bg-amber-500'}`}
                    style={{ width: `${r.percentage}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-[#64748B]">
                  <span>Present: {r.present_count} / {r.total_sessions} sessions</span>
                  {r.active_session?.already_marked && (
                    <span className="font-semibold text-emerald-700">✓ Marked for today&apos;s live session</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
