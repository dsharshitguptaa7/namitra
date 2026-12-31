import { ArrowRight, MessageSquare, Send, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { CryptoLoader } from './CryptoLoader';

interface ChatMessage {
  id: number;
  sender: 'bot' | 'user';
  text: string;
  links?: { label: string; to: string }[];
}

const STARTER_PROMPTS = [
  'About Prof. Namita Tiwari',
  'Patents & DST Project',
  'Ph.D. Scholars',
  'Courses & Assignments',
  'Alumni Mentorship',
];

export function NamitraChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      sender: 'bot',
      text: 'Hello! I am the NAMITRA Academic Assistant. Ask me about Prof. Namita Tiwari’s CV, cryptography research, patents, courses, alumni mentors, or how to use the portal.',
      links: [
        { label: 'Faculty Profile', to: '/about' },
        { label: 'Cryptography Lab', to: '/' },
      ],
    },
  ]);
  const endRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, sending]);

  const ask = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || sending) return;
    const userMsg: ChatMessage = { id: Date.now(), sender: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);
    try {
      const res = await apiRequest<{ reply: string; links?: { label: string; to: string }[] }>(
        '/api/public/chat',
        {
          method: 'POST',
          body: JSON.stringify({ message: trimmed }),
        },
      );
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, sender: 'bot', text: res.reply, links: res.links },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'bot',
          text: 'Could not reach the academic assistant right now. Please try again in a moment.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(input);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 sm:bottom-6 sm:right-6">
      {open && (
        <div className="animate-fade-slide-up mb-3 flex h-[480px] max-h-[75vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[#14213D]/18 bg-[#FAF7F2] shadow-2xl sm:w-96">
          {/* Header */}
          <div className="flex items-center justify-between bg-[#14213D] px-4 py-3 text-[#FAF7F2]">
            <div className="flex items-center gap-2.5">
              <img
                src="/namitra-logo.svg"
                alt="NAMITRA Logo"
                className="h-8 w-8 rounded-full object-cover border border-[#C59B27]/60"
              />
              <div>
                <div className="font-editorial text-base font-bold text-white leading-tight">
                  NAMITRA Assistant
                </div>
                <div className="flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-[#DFC06B]">
                  <Sparkles className="h-2.5 w-2.5" /> Crypto &amp; Academic Guide
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Close Chatbot"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                    m.sender === 'user'
                      ? 'bg-[#14213D] text-[#FAF7F2] rounded-br-sm'
                      : 'border border-[#14213D]/10 bg-white text-[#14213D] rounded-bl-sm'
                  }`}
                >
                  {m.text}
                </div>
                {m.links && m.links.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {m.links.map((lk) => (
                      <button
                        key={lk.to + lk.label}
                        type="button"
                        onClick={() => {
                          navigate(lk.to);
                          setOpen(false);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[#C59B27]/50 bg-[#F3EDE2] px-2.5 py-1 text-[11px] font-semibold text-[#14213D] hover:bg-[#C59B27] hover:text-[#0C1528]"
                      >
                        <span>{lk.label}</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="rounded-xl border border-[#14213D]/10 bg-white px-3 py-2 text-[#14213D] inline-block">
                <CryptoLoader variant="inline" label="Querying Archive..." />
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Starter Prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-[#14213D]/10 bg-white/70 px-3 py-2">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => ask(prompt)}
                className="shrink-0 rounded-full border border-[#14213D]/15 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-medium text-[#14213D] hover:border-[#C59B27]"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-[#14213D]/10 bg-white p-2.5">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about CV, patents, courses..."
              className="flex-1 rounded-xl border border-[#14213D]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#14213D] focus:border-[#C59B27] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#14213D] text-[#DFC06B] disabled:opacity-40"
              aria-label="Send Message"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="ml-auto flex items-center gap-2 rounded-full border border-[#C59B27]/60 bg-[#14213D] px-4 py-3 text-xs font-semibold text-[#DFC06B] shadow-xl transition hover:scale-105 hover:bg-[#0C1528]"
        aria-label="Toggle NAMITRA Assistant"
      >
        <MessageSquare className="h-4 w-4" />
        <span>{open ? 'Close Assistant' : 'Ask NAMITRA'}</span>
      </button>
    </div>
  );
}
