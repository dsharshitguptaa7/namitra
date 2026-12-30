import { MessageSquareQuote, Video } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest, type Testimonial } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function TestimonialsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Testimonial[]>([]);
  const [batchLabel, setBatchLabel] = useState('2024–25');
  const [courseName, setCourseName] = useState('');
  const [quote, setQuote] = useState('');
  const [consent, setConsent] = useState(true);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiRequest<Testimonial[]>('/api/public/testimonials').then(setItems).catch(console.error);
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/community/testimonials', {
      method: 'POST',
      body: JSON.stringify({
        batch_label: batchLabel,
        course_name: courseName,
        quote,
        consent_public: consent,
      }),
    });
    setQuote('');
    setCourseName('');
    setMsg('Thank you! Your feedback has been submitted for Faculty Admin approval.');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-12">
      <div className="space-y-3 border-b border-[#14213D]/10 pb-8">
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
          Community &amp; Legacy • 13 Student Feedback &amp; Testimonials
        </div>
        <h1 className="font-editorial text-4xl font-bold text-[#14213D] sm:text-5xl">
          Student & Alumni Voices
        </h1>
        <p className="text-base text-[#475569] max-w-2xl">
          Published strictly with student & alumni consent and Faculty Admin moderation.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {items.map((t) => (
          <div key={t.id} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <MessageSquareQuote className="h-5 w-5 text-[#C59B27]" />
              {t.testimonial_type === 'Video' && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#8A6A16]">
                  <Video className="h-3.5 w-3.5" /> Video Reflection
                </span>
              )}
            </div>
            <p className="text-sm leading-relaxed text-[#14213D]">“{t.quote}”</p>
            <div className="text-xs text-[#64748B]">
              <span className="font-semibold text-[#14213D]">{t.name}</span> ({t.batch_label}) • {t.course_name}
            </div>
          </div>
        ))}
      </div>

      {user && (
        <form onSubmit={handleSubmit} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
          <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Share Your Experience</h2>
          {msg && <div className="text-xs font-semibold text-emerald-700">{msg}</div>}
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={batchLabel}
              onChange={(e) => setBatchLabel(e.target.value)}
              placeholder="Batch (e.g. 2024–25)"
              className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
            />
            <input
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              placeholder="Course Name"
              className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
            />
          </div>
          <textarea
            required
            rows={3}
            value={quote}
            onChange={(e) => setQuote(e.target.value)}
            placeholder="Share your learning experience..."
            className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
          <label className="flex items-center gap-2 text-xs text-[#475569]">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            I consent to publish my feedback publicly on NAMITRA after Faculty Admin review.
          </label>
          <button type="submit" className="rounded-lg bg-[#14213D] px-5 py-2 text-xs font-semibold text-white">
            Submit Feedback
          </button>
        </form>
      )}
    </div>
  );
}
