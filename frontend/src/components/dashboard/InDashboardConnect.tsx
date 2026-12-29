import { MessageCircle, Send } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest } from '../../api/client';

interface ForumThread {
  id: number;
  batch_label: string;
  topic: string;
  title: string;
  body: string;
  replies: { id: number; body: string }[];
}

export function InDashboardConnect() {
  const [threads, setThreads] = useState<ForumThread[]>([]);
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('Peer Learning');
  const [batchLabel, setBatchLabel] = useState('All Batches');
  const [body, setBody] = useState('');
  const [replyText, setReplyText] = useState<Record<number, string>>({});

  const loadThreads = () => {
    apiRequest<ForumThread[]>('/api/community/forum').then(setThreads).catch(console.error);
  };

  useEffect(() => {
    loadThreads();
  }, []);

  const createThread = async (e: FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/community/forum', {
      method: 'POST',
      body: JSON.stringify({ title, topic, batch_label: batchLabel, body }),
    });
    setTitle('');
    setBody('');
    loadThreads();
  };

  const addReply = async (threadId: number) => {
    const text = replyText[threadId]?.trim();
    if (!text) return;
    await apiRequest(`/api/community/forum/${threadId}/replies`, {
      method: 'POST',
      body: JSON.stringify({ body: text }),
    });
    setReplyText((prev) => ({ ...prev, [threadId]: '' }));
    loadThreads();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={createThread} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-xs space-y-4">
        <h2 className="font-editorial text-2xl font-bold text-[#14213D]">
          Student Connect — Peer & Senior-Junior Forum
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          >
            <option value="Peer Learning">Peer Learning</option>
            <option value="Project Collaboration">Project Collaboration</option>
            <option value="Senior-Junior Q&A">Senior-Junior Q&A</option>
          </select>
          <input
            value={batchLabel}
            onChange={(e) => setBatchLabel(e.target.value)}
            placeholder="Batch (e.g. All Batches, 2024–25)"
            className="rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
          />
        </div>
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Discussion title..."
          className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
        />
        <textarea
          required
          rows={2}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Ask a question, share proof notes, or propose a project..."
          className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
        />
        <button type="submit" className="rounded-lg bg-[#14213D] px-5 py-2 text-xs font-semibold text-white">
          Post Discussion
        </button>
      </form>

      <div className="space-y-4">
        {threads.length === 0 ? (
          <div className="rounded-2xl border border-[#14213D]/12 bg-white p-6 text-sm text-[#64748B]">
            No discussions yet. Start the first conversation above!
          </div>
        ) : (
          threads.map((t) => (
            <div key={t.id} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-xs space-y-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#8A6A16] mb-1">
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>{t.topic}</span> • <span>{t.batch_label}</span>
                </div>
                <h3 className="font-editorial text-2xl font-bold text-[#14213D]">{t.title}</h3>
                <p className="mt-1 text-sm text-[#475569]">{t.body}</p>
              </div>

              {t.replies.length > 0 && (
                <div className="space-y-2 border-l-2 border-[#C59B27]/40 pl-4">
                  {t.replies.map((r) => (
                    <div key={r.id} className="rounded-lg bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#14213D]">
                      {r.body}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <input
                  value={replyText[t.id] ?? ''}
                  onChange={(e) => setReplyText((prev) => ({ ...prev, [t.id]: e.target.value }))}
                  placeholder="Write a reply..."
                  className="flex-1 rounded-lg border border-[#14213D]/20 px-3 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => addReply(t.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#14213D] px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  <Send className="h-3.5 w-3.5" /> Reply
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
