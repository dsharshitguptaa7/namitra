import { useEffect, useState } from 'react';

const CIPHER_GLYPHS = '01⊕⊗λφ∑≡ΔΨΩ𝔽ℤ';

function useCipherScramble(text: string, active = true) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (!active) {
      setDisplay(text);
      return;
    }
    let frame = 0;
    const id = window.setInterval(() => {
      frame += 1;
      const revealCount = Math.floor((frame % (text.length + 14)) / 1.35);
      const next = text
        .split('')
        .map((ch, idx) => {
          if (ch === ' ') return ' ';
          if (idx < revealCount) return ch;
          return CIPHER_GLYPHS[(frame + idx * 3) % CIPHER_GLYPHS.length];
        })
        .join('');
      setDisplay(next);
    }, 95);
    return () => window.clearInterval(id);
  }, [text, active]);

  return display;
}

const ROTOR_TICKS = Array.from({ length: 24 }, (_, i) => i * 15);

export function CipherWheel({
  size = 56,
  tone = 'gold',
}: {
  size?: number;
  tone?: 'gold' | 'light';
}) {
  const ringStroke = tone === 'light' ? '#DFC06B' : '#C59B27';
  const innerStroke = tone === 'light' ? '#FAF7F2' : '#14213D';

  return (
    <div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      {/* Outer 24-tick azimuth cipher rotor */}
      <svg
        viewBox="0 0 80 80"
        className="absolute inset-0 h-full w-full animate-cipher-spin"
        fill="none"
      >
        <circle
          cx="40"
          cy="40"
          r="36"
          stroke={ringStroke}
          strokeOpacity="0.45"
          strokeWidth="1"
        />
        <circle
          cx="40"
          cy="40"
          r="33"
          stroke={ringStroke}
          strokeWidth="1.5"
          strokeDasharray="5 4 1.5 4"
          strokeLinecap="round"
        />
        {ROTOR_TICKS.map((deg) => (
          <line
            key={deg}
            x1="40"
            y1="4"
            x2="40"
            y2={deg % 45 === 0 ? '9' : '6.8'}
            stroke={ringStroke}
            strokeOpacity={deg % 45 === 0 ? '0.95' : '0.45'}
            strokeWidth={deg % 45 === 0 ? '1.4' : '0.9'}
            transform={`rotate(${deg} 40 40)`}
          />
        ))}
      </svg>

      {/* Middle counter-rotating elliptic lattice octagon */}
      <svg
        viewBox="0 0 80 80"
        className="absolute inset-0 h-full w-full animate-cipher-spin-reverse"
        fill="none"
      >
        <circle
          cx="40"
          cy="40"
          r="24"
          stroke={innerStroke}
          strokeOpacity="0.32"
          strokeWidth="1.2"
          strokeDasharray="2 4"
        />
        <polygon
          points="40,16 57,23 64,40 57,57 40,64 23,57 16,40 23,23"
          stroke={ringStroke}
          strokeOpacity="0.65"
          strokeWidth="1.1"
        />
        <circle cx="40" cy="16" r="2" fill="#DFC06B" />
        <circle cx="40" cy="64" r="2" fill="#DFC06B" />
        <circle cx="16" cy="40" r="2" fill="#DFC06B" />
        <circle cx="64" cy="40" r="2" fill="#DFC06B" />
      </svg>

      {/* Central cryptographic core */}
      <div
        className="animate-cipher-pulse flex items-center justify-center rounded-full border border-[#C59B27]/60 bg-[#14213D] font-mono font-bold text-[#DFC06B] shadow-sm"
        style={{ width: Math.max(20, size * 0.36), height: Math.max(20, size * 0.36), fontSize: Math.max(10, size * 0.18) }}
      >
        λ
      </div>
    </div>
  );
}

export function CryptoLoader({
  label = 'Verifying & Syncing...',
  sublabel = 'LWE • SHA-256 • Lattice Integrity',
  variant = 'card',
}: {
  label?: string;
  sublabel?: string;
  variant?: 'inline' | 'card' | 'overlay';
}) {
  const scrambled = useCipherScramble(label, true);

  if (variant === 'inline') {
    return (
      <span className="inline-flex items-center gap-2">
        <span className="relative inline-flex h-4 w-4 items-center justify-center">
          <span className="absolute inset-0 rounded-full border-2 border-[#DFC06B]/30 border-t-[#DFC06B] animate-cipher-spin-fast" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#DFC06B] animate-cipher-pulse" />
        </span>
        <span className="font-mono text-xs">{scrambled}</span>
      </span>
    );
  }

  if (variant === 'overlay') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1528]/45 backdrop-blur-[3px] px-4">
        <div className="animate-fade-slide-up w-full max-w-sm rounded-2xl border border-[#C59B27]/45 bg-[#FAF7F2] p-7 text-center shadow-2xl">
          <div className="mx-auto mb-3.5 flex justify-center">
            <CipherWheel size={72} />
          </div>
          <div className="font-mono text-sm font-bold tracking-tight text-[#14213D]">{scrambled}</div>
          <div className="mt-1.5 text-[10px] font-mono uppercase tracking-[0.2em] text-[#8A6A16]">
            {sublabel}
          </div>
          <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-[#14213D]/10">
            <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#C59B27] via-[#DFC06B] to-[#C59B27] animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-slide-up rounded-2xl border border-[#14213D]/12 bg-white/95 p-8 text-center shadow-xs">
      <div className="mx-auto mb-3 flex justify-center">
        <CipherWheel size={64} />
      </div>
      <div className="font-mono text-sm font-semibold text-[#14213D]">{scrambled}</div>
      <div className="mt-1 text-[10px] font-mono uppercase tracking-[0.2em] text-[#8A6A16]">
        {sublabel}
      </div>
    </div>
  );
}

const HANDSHAKE_STEPS = [
  '01. LATTICE PARAMS',
  '02. ECC VERIFICATION',
  '03. UNIVERSE READY',
];

export function CryptoSplash({ onDone }: { onDone?: () => void }) {
  const [step, setStep] = useState(0);
  const [fading, setFading] = useState(false);
  const [hidden, setHidden] = useState(false);
  const scrambled = useCipherScramble('Initializing Cryptographic Monograph...', !fading);

  useEffect(() => {
    const s1 = window.setTimeout(() => setStep(1), 900);
    const s2 = window.setTimeout(() => setStep(2), 1850);
    const fadeTimer = window.setTimeout(() => setFading(true), 2550);
    const hideTimer = window.setTimeout(() => {
      setHidden(true);
      onDone?.();
    }, 3100);
    return () => {
      window.clearTimeout(s1);
      window.clearTimeout(s2);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [onDone]);

  if (hidden) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#0C1528] text-[#FAF7F2] transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="bg-lattice pointer-events-none absolute inset-0 opacity-30" />
      <div className="relative z-10 flex w-full max-w-md flex-col items-center px-6 text-center space-y-5">
        <div className="relative flex items-center justify-center">
          <CipherWheel size={108} tone="light" />
          <img
            src="/namitra-logo.svg"
            alt="NAMITRA Logo"
            className="absolute h-10 w-10 rounded-full object-cover border border-[#DFC06B]/70 shadow-md"
          />
        </div>

        <div className="space-y-1.5">
          <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#DFC06B]/80">
            Prof. Namita Tiwari • Cryptography & Mathematics
          </div>
          <div className="font-editorial text-4xl font-bold tracking-wide text-white sm:text-5xl">
            NAMITRA
          </div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#DFC06B]">
            Beyond Teaching — My Academic Universe
          </div>
        </div>

        {/* 3-stage cryptographic handshake indicator */}
        <div className="w-full space-y-2.5 pt-1">
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#C59B27] to-[#DFC06B] transition-all duration-300"
              style={{ width: `${((step + 1) / HANDSHAKE_STEPS.length) * 100}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono tracking-wider">
            {HANDSHAKE_STEPS.map((label, idx) => (
              <span
                key={label}
                className={idx <= step ? 'text-[#DFC06B] font-semibold' : 'text-slate-500'}
              >
                {label}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-full border border-[#C59B27]/35 bg-[#14213D]/85 px-4 py-1.5 font-mono text-xs text-[#DFC06B]">
          {scrambled}
        </div>
      </div>
    </div>
  );
}
