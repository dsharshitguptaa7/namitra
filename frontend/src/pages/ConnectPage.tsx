import { MessageCircle, Send, Users } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface ForumThread {
  id: number;
  batch_label: string;
  topic: string;
  title: string;
  body: string;
  is_pinned: boolean;
  replies: { id: number; body: string }[];
}

export function ConnectPage() {
  const { user } = useAuth();
  const [threads, setThreads] = useState<ForumThread[]>([]);
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('Peer Learning');
  const [batchLabel, setBatchLabel] = useState('All Batches');
  const [body, setBody] = useState('');
  const [replyText, setReplyText] = useState<Record<number, string>>({});

  const loadThreads = () => {
    if (!user) return;
    apiRequest<ForumThread[]>('/api/community/forum').then(setThreads).catch(console.error);
  };

  useEffect(() => {
    loadThreads();
  }, [user]);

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
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-3 border-b border-[#14213D]/10 pb-8">
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A6A16]">
          Community &amp; Legacy • 11 Student Connect
        </div>
        <h1 className="font-editorial text-4xl font-bold text-[#14213D] sm:text-5xl">
          Student Connect — Peer & Cross-Batch Community
        </h1>
        <p className="text-base text-[#475569] max-w-2xl">
          A private, invite-only space for batch-wise communities, peer-to-peer problem solving, project collaboration, and senior-junior interaction.
        </p>
      </div>

      {!user ? (
        <div className="rounded-2xl border border-[#14213D]/12 bg-white p-10 text-center space-y-4">
          <Users className="mx-auto h-10 w-10 text-[#C59B27]" />
          <h2 className="font-editorial text-2xl font-bold text-[#14213D]">
            Invite-Only Community Space
          </h2>
          <p className="text-sm text-[#475569] max-w-md mx-auto">
            Sign in with your verified NAMITRA Student or Alumni account to view discussions, collaborate on projects, and interact across batches.
          </p>
          <Link
            to="/portal"
            className="inline-block rounded-lg bg-[#14213D] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2]"
          >
            Sign In at Portal →
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          <form onSubmit={createThread} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
            <h2 className="font-editorial text-2xl font-bold text-[#14213D]">Start a Discussion or Project Collab</h2>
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
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share your question, proof idea, or collaboration call..."
              className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-lg bg-[#14213D] px-5 py-2 text-xs font-semibold text-white">
              Post Thread
            </button>
          </form>

          <div className="space-y-4">
            {threads.map((t) => (
              <div key={t.id} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 space-y-4">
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
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
