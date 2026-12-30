import { AlertTriangle, KeyRound, Lock, RefreshCw, ShieldCheck, Unlock } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MathFormula } from './MathFormula';

type LabMode = 'cipher' | 'dh' | 'rsa' | 'avalanche';

function gcd(a: number, b: number): number {
  let x = a;
  let y = b;
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

function modInverse(e: number, phi: number): number {
  let t = 0;
  let newT = 1;
  let r = phi;
  let newR = e;
  while (newR !== 0) {
    const q = Math.floor(r / newR);
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }
  return t < 0 ? t + phi : t;
}

function modPow(base: number, exp: number, mod: number): number {
  let result = 1;
  let b = base % mod;
  let e = exp;
  while (e > 0) {
    if (e % 2 === 1) result = (result * b) % mod;
    e = Math.floor(e / 2);
    b = (b * b) % mod;
  }
  return result;
}

function shiftText(text: string, shift: number): string {
  const s = ((shift % 26) + 26) % 26;
  return text
    .toUpperCase()
    .split('')
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) {
        return String.fromCharCode(((code - 65 + s) % 26) + 65);
      }
      return ch;
    })
    .join('');
}

function deterministicHexHash(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i * 31;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const p1 = (h1 >>> 0).toString(16).padStart(8, '0').toUpperCase();
  const p2 = (h2 >>> 0).toString(16).padStart(8, '0').toUpperCase();
  const p3 = ((h1 ^ h2) >>> 0).toString(16).padStart(8, '0').toUpperCase();
  const p4 = ((Math.imul(h1, 31) ^ (h2 >>> 3)) >>> 0).toString(16).padStart(8, '0').toUpperCase();
  return `${p1}${p2}${p3}${p4}`;
}

export function CryptoPlayground() {
  const [mode, setMode] = useState<LabMode>('cipher');

  // Mode 1: Modular Shift Cipher
  const [plaintext, setPlaintext] = useState('NAMITRA CRYPTO');
  const [shiftKey, setShiftKey] = useState(7);
  const [isDecrypted, setIsDecrypted] = useState(false);

  // Mode 2: Diffie-Hellman
  const [primeP, setPrimeP] = useState(23);
  const [genG, setGenG] = useState(5);
  const [aliceSecret, setAliceSecret] = useState(6);
  const [bobSecret, setBobSecret] = useState(15);

  // Mode 3: RSA Digital Signature
  const [rsaPair, setRsaPair] = useState<'11-13' | '17-19' | '23-29'>('11-13');
  const [rsaMsg, setRsaMsg] = useState(42);
  const [tamperSig, setTamperSig] = useState(false);

  // Mode 4: Avalanche Hash
  const [hashInputA, setHashInputA] = useState('Lattice Security 2026');
  const [hashInputB, setHashInputB] = useState('Lattice Security 2027');

  const rsa = useMemo(() => {
    const [p, q] = rsaPair.split('-').map(Number);
    const n = p * q;
    const phi = (p - 1) * (q - 1);
    const e = [7, 11, 13, 17, 19].find((cand) => cand < phi && gcd(cand, phi) === 1) ?? 7;
    const d = modInverse(e, phi);
    const safeM = Math.max(2, Math.min(n - 1, rsaMsg));
    const sig = modPow(safeM, d, n);
    const activeSig = tamperSig ? (sig + 1) % n : sig;
    const verifiedM = modPow(activeSig, e, n);
    const valid = verifiedM === safeM;
    return { p, q, n, phi, e, d, m: safeM, sig, activeSig, verifiedM, valid };
  }, [rsaPair, rsaMsg, tamperSig]);

  const ciphertext = useMemo(() => shiftText(plaintext, shiftKey), [plaintext, shiftKey]);
  const recovered = useMemo(() => shiftText(ciphertext, -shiftKey), [ciphertext, shiftKey]);

  const alicePub = useMemo(() => modPow(genG, aliceSecret, primeP), [genG, aliceSecret, primeP]);
  const bobPub = useMemo(() => modPow(genG, bobSecret, primeP), [genG, bobSecret, primeP]);
  const sharedAlice = useMemo(() => modPow(bobPub, aliceSecret, primeP), [bobPub, aliceSecret, primeP]);
  const sharedBob = useMemo(() => modPow(alicePub, bobSecret, primeP), [alicePub, bobSecret, primeP]);

  const hashA = useMemo(() => deterministicHexHash(hashInputA), [hashInputA]);
  const hashB = useMemo(() => deterministicHexHash(hashInputB), [hashInputB]);
  const diffCount = useMemo(
    () => hashA.split('').filter((ch, idx) => ch !== hashB[idx]).length,
    [hashA, hashB],
  );

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-3xl border border-[#14213D]/15 bg-[#0C1528] p-6 sm:p-10 text-[#FAF7F2] shadow-2xl">
        <div className="bg-lattice pointer-events-none absolute inset-0 opacity-25" />

        <div className="relative z-10 space-y-8">
          {/* Header & Mode Switcher */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#C59B27]/40 bg-[#C59B27]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#DFC06B]">
                <KeyRound className="h-3.5 w-3.5" /> Interactive Cryptography Lab
              </div>
              <h2 className="font-editorial text-3xl font-bold text-white sm:text-4xl">
                Experience Mathematics in Motion
              </h2>
              <p className="max-w-2xl text-sm text-slate-300">
                Explore live encryption, Diffie–Hellman key exchange, and hash avalanche diffusion—the core ideas taught in Prof. Namita Tiwari&apos;s classrooms.
              </p>
            </div>

            <div className="flex w-full flex-wrap gap-1.5 rounded-xl border border-white/10 bg-white/5 p-1.5 sm:w-auto">
              {[
                { key: 'cipher', label: 'Modular Cipher' },
                { key: 'dh', label: 'Diffie–Hellman' },
                { key: 'rsa', label: 'RSA Signature' },
                { key: 'avalanche', label: 'Hash Avalanche' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setMode(t.key as LabMode)}
                  className={`flex-1 sm:flex-none rounded-lg px-3 py-2 text-center text-xs font-semibold transition-all ${
                    mode === t.key
                      ? 'bg-[#C59B27] text-[#0C1528] shadow-sm'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* MODE 1: MODULAR SHIFT CIPHER */}
          {mode === 'cipher' && (
            <div className="grid gap-6 lg:grid-cols-12 items-start">
              <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#14213D]/80 p-5 space-y-4">
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-[#DFC06B] mb-1.5">
                    Plaintext Message (M)
                  </label>
                  <input
                    value={plaintext}
                    maxLength={24}
                    onChange={(e) => setPlaintext(e.target.value)}
                    placeholder="Type message..."
                    className="w-full rounded-lg border border-white/15 bg-[#0C1528] px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#C59B27] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#DFC06B] mb-1.5">
                    <span>Secret Key Shift (k)</span>
                    <span className="rounded bg-[#C59B27]/20 px-2 py-0.5 text-xs font-bold">k = {shiftKey}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={25}
                    value={shiftKey}
                    onChange={(e) => setShiftKey(Number(e.target.value))}
                    className="w-full accent-[#C59B27]"
                  />
                </div>

                <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#0C1528]/80 px-3 py-3 text-center text-xs text-[#DFC06B]">
                  <MathFormula tex={`E_k(x) = (x + ${shiftKey}) \\bmod 26 \\quad | \\quad D_k(y) = (y - ${shiftKey}) \\bmod 26`} />
                </div>

                <button
                  type="button"
                  onClick={() => setIsDecrypted((v) => !v)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#C59B27] px-4 py-2.5 text-xs font-bold text-[#0C1528] transition hover:bg-[#DFC06B]"
                >
                  {isDecrypted ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                  {isDecrypted ? 'Lock into Ciphertext' : 'Decrypt Back to Plaintext'}
                </button>
              </div>

              <div className="lg:col-span-7 rounded-2xl border border-[#C59B27]/25 bg-[#14213D]/60 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#DFC06B]">
                    {isDecrypted ? 'Decrypted Output D_k(C)' : 'Encrypted Ciphertext E_k(M)'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-mono text-emerald-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {isDecrypted ? 'Plaintext Restored' : 'Encrypted Live'}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(isDecrypted ? recovered : ciphertext).split('').map((ch, idx) => (
                    <div
                      key={`${idx}-${ch}`}
                      className="flex h-10 w-8.5 sm:h-11 sm:w-10 flex-col items-center justify-center rounded-lg border border-[#C59B27]/35 bg-[#0C1528] transition-all duration-300"
                    >
                      <span className="font-mono text-base font-bold text-[#DFC06B]">
                        {ch === ' ' ? '␣' : ch}
                      </span>
                      <span className="text-[9px] font-mono text-slate-400">
                        {plaintext[idx]?.toUpperCase() || ' '}
                      </span>
                    </div>
                  ))}
                </div>

                <p className="text-xs text-slate-300 font-mono">
                  {isDecrypted
                    ? `Ciphertext "${ciphertext}" → (-${shiftKey} mod 26) → "${recovered}"`
                    : `Plaintext "${plaintext.toUpperCase()}" → (+${shiftKey} mod 26) → "${ciphertext}"`}
                </p>
              </div>
            </div>
          )}

          {/* MODE 2: DIFFIE-HELLMAN KEY EXCHANGE */}
          {mode === 'dh' && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-4 rounded-2xl border border-white/10 bg-[#14213D]/70 p-4">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#DFC06B] mb-1">Public Prime (p)</label>
                  <select
                    value={primeP}
                    onChange={(e) => setPrimeP(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/15 bg-[#0C1528] px-3 py-2 font-mono text-xs text-white"
                  >
                    <option value={23}>p = 23</option>
                    <option value={47}>p = 47</option>
                    <option value={97}>p = 97</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#DFC06B] mb-1">Generator (g)</label>
                  <select
                    value={genG}
                    onChange={(e) => setGenG(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/15 bg-[#0C1528] px-3 py-2 font-mono text-xs text-white"
                  >
                    <option value={2}>g = 2</option>
                    <option value={5}>g = 5</option>
                    <option value={7}>g = 7</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#DFC06B] mb-1">
                    Alice Secret (a = {aliceSecret})
                  </label>
                  <input
                    type="range"
                    min={2}
                    max={20}
                    value={aliceSecret}
                    onChange={(e) => setAliceSecret(Number(e.target.value))}
                    className="w-full accent-[#C59B27] mt-2"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#DFC06B] mb-1">
                    Bob Secret (b = {bobSecret})
                  </label>
                  <input
                    type="range"
                    min={2}
                    max={20}
                    value={bobSecret}
                    onChange={(e) => setBobSecret(Number(e.target.value))}
                    className="w-full accent-[#C59B27] mt-2"
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-[#14213D]/70 p-5 space-y-2">
                  <div className="text-xs font-mono uppercase tracking-wider text-[#DFC06B]">1. Alice Computes</div>
                  <div className="font-mono text-sm text-white">
                    A = {genG}^{aliceSecret} mod {primeP} = <span className="text-lg font-bold text-[#DFC06B]">{alicePub}</span>
                  </div>
                  <div className="text-[11px] text-slate-400">Sends public A = {alicePub} over open channel</div>
                </div>

                <div className="rounded-2xl border border-[#C59B27]/45 bg-[#14213D] p-5 text-center space-y-2">
                  <div className="text-xs font-mono uppercase tracking-wider text-emerald-300">Shared Secret Key</div>
                  <div className="font-mono text-3xl font-bold text-[#DFC06B]">S = {sharedAlice}</div>
                  <div className="text-[11px] font-mono text-slate-300">
                    Alice: {bobPub}^{aliceSecret} mod {primeP} = {sharedAlice} • Bob: {alicePub}^{bobSecret} mod {primeP} = {sharedBob}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#14213D]/70 p-5 space-y-2">
                  <div className="text-xs font-mono uppercase tracking-wider text-[#DFC06B]">2. Bob Computes</div>
                  <div className="font-mono text-sm text-white">
                    B = {genG}^{bobSecret} mod {primeP} = <span className="text-lg font-bold text-[#DFC06B]">{bobPub}</span>
                  </div>
                  <div className="text-[11px] text-slate-400">Sends public B = {bobPub} over open channel</div>
                </div>
              </div>
            </div>
          )}

          {/* MODE 3: RSA DIGITAL SIGNATURE */}
          {mode === 'rsa' && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3 rounded-2xl border border-white/10 bg-[#14213D]/70 p-4">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#DFC06B] mb-1">
                    Select Primes (p, q)
                  </label>
                  <select
                    value={rsaPair}
                    onChange={(e) => setRsaPair(e.target.value as '11-13' | '17-19' | '23-29')}
                    className="w-full rounded-lg border border-white/15 bg-[#0C1528] px-3 py-2 font-mono text-xs text-white"
                  >
                    <option value="11-13">p = 11, q = 13 (n = 143)</option>
                    <option value="17-19">p = 17, q = 19 (n = 323)</option>
                    <option value="23-29">p = 23, q = 29 (n = 667)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#DFC06B] mb-1">
                    Message Digest (m = {rsa.m})
                  </label>
                  <input
                    type="range"
                    min={2}
                    max={rsa.n - 1}
                    value={rsa.m}
                    onChange={(e) => setRsaMsg(Number(e.target.value))}
                    className="w-full accent-[#C59B27] mt-2"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => setTamperSig((v) => !v)}
                    className={`w-full rounded-lg px-3 py-2 font-mono text-xs font-semibold transition ${
                      tamperSig
                        ? 'bg-red-500/20 text-red-200 border border-red-400/50'
                        : 'border border-[#C59B27]/40 bg-[#0C1528] text-[#DFC06B] hover:bg-[#C59B27] hover:text-[#0C1528]'
                    }`}
                  >
                    {tamperSig ? 'Tampered (σ + 1) — Restore' : 'Simulate Tampering (σ + 1)'}
                  </button>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-[#14213D]/70 p-5 space-y-2">
                  <div className="text-xs font-mono uppercase tracking-wider text-[#DFC06B]">1. Key Generation</div>
                  <div className="font-mono text-xs text-slate-200 space-y-1">
                    <div>n = {rsa.p} × {rsa.q} = <strong className="text-white">{rsa.n}</strong></div>
                    <div>φ(n) = {rsa.phi} • Public e = <strong className="text-[#DFC06B]">{rsa.e}</strong></div>
                    <div>Private d ≡ e⁻¹ mod φ(n) = <strong className="text-[#DFC06B]">{rsa.d}</strong></div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#C59B27]/35 bg-[#14213D]/80 p-5 space-y-2">
                  <div className="text-xs font-mono uppercase tracking-wider text-[#DFC06B]">2. Sign with Private Key</div>
                  <div className="overflow-x-auto text-xs text-[#DFC06B]">
                    <MathFormula tex={`\\sigma = ${rsa.m}^{${rsa.d}} \\bmod ${rsa.n} = ${rsa.sig}`} />
                  </div>
                  <div className="font-mono text-xs text-slate-300">
                    Transmitted σ = <strong className="text-white">{rsa.activeSig}</strong>
                  </div>
                </div>

                <div
                  className={`rounded-2xl border p-5 space-y-2 ${
                    rsa.valid
                      ? 'border-emerald-400/40 bg-emerald-950/35'
                      : 'border-red-400/50 bg-red-950/35'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider">
                    <span className={rsa.valid ? 'text-emerald-300' : 'text-red-300'}>
                      3. Verify with Public Key
                    </span>
                    {rsa.valid ? (
                      <ShieldCheck className="h-4 w-4 text-emerald-300" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-red-300" />
                    )}
                  </div>
                  <div className="font-mono text-xs text-white">
                    m&apos; = {rsa.activeSig}^{rsa.e} mod {rsa.n} = <strong className="text-base">{rsa.verifiedM}</strong>
                  </div>
                  <div className={`text-xs font-semibold ${rsa.valid ? 'text-emerald-300' : 'text-red-300'}`}>
                    {rsa.valid ? `Valid Signature (m' = m = ${rsa.m})` : `Invalid! Expected ${rsa.m}, got ${rsa.verifiedM}`}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MODE 4: AVALANCHE EFFECT */}
          {mode === 'avalanche' && (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-[#14213D]/75 p-5 space-y-3">
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-[#DFC06B]">
                    Input A
                  </label>
                  <input
                    value={hashInputA}
                    onChange={(e) => setHashInputA(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#0C1528] px-3 py-2 font-mono text-sm text-white"
                  />
                  <div className="rounded-lg bg-[#0C1528] p-3 font-mono text-xs tracking-wider break-all text-slate-200">
                    {hashA}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#14213D]/75 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-[#DFC06B]">
                      Input B (Change 1 char!)
                    </label>
                    <button
                      type="button"
                      onClick={() => setHashInputB(hashInputA.slice(0, -1) + (hashInputA.endsWith('!') ? '.' : '!'))}
                      className="inline-flex items-center gap-1 text-[11px] font-mono text-[#DFC06B] hover:underline"
                    >
                      <RefreshCw className="h-3 w-3" /> Flip 1 char
                    </button>
                  </div>
                  <input
                    value={hashInputB}
                    onChange={(e) => setHashInputB(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#0C1528] px-3 py-2 font-mono text-sm text-white"
                  />
                  <div className="rounded-lg bg-[#0C1528] p-3 font-mono text-xs tracking-wider break-all">
                    {hashB.split('').map((ch, idx) => (
                      <span
                        key={idx}
                        className={ch !== hashA[idx] ? 'text-[#DFC06B] font-bold' : 'text-slate-500'}
                      >
                        {ch}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="text-center font-mono text-xs text-slate-300">
                Avalanche Diffusion: <span className="font-bold text-[#DFC06B]">{diffCount} / {hashA.length}</span> hex nibbles changed ({Math.round((diffCount / hashA.length) * 100)}%)
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
