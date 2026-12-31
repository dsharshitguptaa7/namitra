import { Briefcase, ExternalLink, Image as ImageIcon, Send, ThumbsUp, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest, type User } from '../../api/client';
import { CryptoLoader } from '../CryptoLoader';

interface FeedPost {
  id: number;
  author_id: number;
  author_name: string;
  author_headline: string;
  batch_label: string;
  post_type: string;
  title: string;
  content: string;
  image_url: string;
  external_link: string;
  likes_count: number;
  liked_by_me: boolean;
  can_delete: boolean;
  created_at: string | null;
}

const POST_TYPES = ['Update', 'Internship', 'PhD', 'Opportunity', 'Achievement'] as const;

export function InDashboardFeed({ user }: { user: User }) {
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [postType, setPostType] = useState<string>('Update');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [externalLink, setExternalLink] = useState('');
  const [posting, setPosting] = useState(false);

  const canPost = user.role === 'alumni' || user.role === 'admin';

  const loadFeed = async () => {
    const rows = await apiRequest<FeedPost[]>('/api/community/feed');
    setPosts(rows);
  };

  useEffect(() => {
    loadFeed()
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const submitPost = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setPosting(true);
    try {
      await apiRequest('/api/community/feed', {
        method: 'POST',
        body: JSON.stringify({
          post_type: postType,
          title: title.trim(),
          content: content.trim(),
          image_url: imageUrl.trim(),
          external_link: externalLink.trim(),
        }),
      });
      setTitle('');
      setContent('');
      setImageUrl('');
      setExternalLink('');
      await loadFeed();
    } finally {
      setPosting(false);
    }
  };

  const toggleLike = async (postId: number) => {
    const res = await apiRequest<{ likes_count: number; liked_by_me: boolean }>(
      `/api/community/feed/${postId}/like`,
      { method: 'POST' },
    );
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, likes_count: res.likes_count, liked_by_me: res.liked_by_me } : p,
      ),
    );
  };

  const deletePost = async (postId: number) => {
    await apiRequest(`/api/community/feed/${postId}`, { method: 'DELETE' });
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  if (loading) {
    return <CryptoLoader label="Loading Alumni Network Feed..." sublabel="Updates • Internships • Ph.D. Openings" />;
  }

  return (
    <div className="space-y-6">
      {canPost && (
        <form onSubmit={submitPost} className="rounded-2xl border border-[#14213D]/12 bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-2xl font-bold text-[#14213D]">
              Share an Update or Opportunity
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {POST_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPostType(t)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    postType === t
                      ? 'bg-[#14213D] text-[#DFC06B]'
                      : 'border border-[#14213D]/15 bg-[#FAF7F2] text-[#14213D]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Headline (e.g. Summer Cryptography Research Internship at ETH / Career Milestone)"
            className="w-full rounded-xl border border-[#14213D]/20 px-3.5 py-2.5 text-sm"
          />

          <textarea
            required
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your update, advice for juniors, eligibility, or application details..."
            className="w-full rounded-xl border border-[#14213D]/20 px-3.5 py-2.5 text-sm"
          />

          <div className="rounded-xl border border-[#C59B27]/30 bg-[#FAF7F2] p-3.5 space-y-2.5">
            <div className="flex items-start gap-2 text-xs text-[#8A6A16]">
              <ImageIcon className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                <strong>Image Link Tip:</strong> To keep portal storage light, upload your photo/poster to your own{' '}
                <strong>Cloudinary</strong> account (or image host) and paste the direct image URL below.
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Optional Image URL (https://res.cloudinary.com/...)"
                className="w-full rounded-lg border border-[#14213D]/15 bg-white px-3 py-2 text-xs"
              />
              <input
                type="url"
                value={externalLink}
                onChange={(e) => setExternalLink(e.target.value)}
                placeholder="Optional Apply / Reference Link (https://...)"
                className="w-full rounded-lg border border-[#14213D]/15 bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={posting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#14213D] px-5 py-2.5 text-xs font-semibold text-[#DFC06B] hover:bg-[#0C1528] disabled:opacity-70"
          >
            {posting ? (
              <CryptoLoader variant="inline" label="Publishing..." />
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                <span>Publish to Network Feed</span>
              </>
            )}
          </button>
        </form>
      )}

      {posts.length === 0 ? (
        <div className="rounded-2xl border border-[#14213D]/12 bg-white p-10 text-center space-y-2">
          <Briefcase className="mx-auto h-8 w-8 text-[#C59B27]" />
          <div className="font-editorial text-2xl font-bold text-[#14213D]">No Network Updates Yet</div>
          <p className="text-sm text-[#64748B]">
            Alumni career milestones, research openings, and internship referrals will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => {
            const initials = post.author_name
              .split(' ')
              .map((w) => w[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <article key={post.id} className="rounded-2xl border border-[#14213D]/12 bg-white p-5 sm:p-6 shadow-xs space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#14213D] font-editorial text-base font-bold text-[#DFC06B]">
                      {initials}
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-[#14213D]">{post.author_name}</div>
                      <div className="text-xs text-[#64748B]">
                        {post.author_headline}
                        {post.batch_label ? ` • ${post.batch_label}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#F3EDE2] px-3 py-1 text-[11px] font-semibold text-[#8A6A16]">
                      {post.post_type}
                    </span>
                    {post.can_delete && (
                      <button
                        type="button"
                        onClick={() => deletePost(post.id)}
                        className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                        title="Delete Post"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-editorial text-xl sm:text-2xl font-bold text-[#14213D]">{post.title}</h3>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[#475569]">{post.content}</p>
                </div>

                {post.image_url && (
                  <img
                    src={post.image_url}
                    alt={post.title}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                    className="max-h-80 w-full rounded-xl object-cover border border-[#14213D]/10"
                  />
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#14213D]/8 pt-3">
                  <button
                    type="button"
                    onClick={() => toggleLike(post.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      post.liked_by_me
                        ? 'bg-[#14213D] text-[#DFC06B]'
                        : 'border border-[#14213D]/15 bg-[#FAF7F2] text-[#14213D] hover:border-[#C59B27]'
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    <span>{post.likes_count}</span>
                  </button>

                  {post.external_link && (
                    <a
                      href={post.external_link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#C59B27] px-3.5 py-1.5 text-xs font-semibold text-[#0C1528] hover:bg-[#DFC06B]"
                    >
                      <span>View / Apply</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
