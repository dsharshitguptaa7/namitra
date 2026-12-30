import { useEffect, useRef } from 'react';

const GLYPHS = ['λ', 'φ', '⊕', '𝔽p', 'ℤq', '∑', '≡', '⊗', 'pk', 'σ', 'Δ', '0xA9'];

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  glyph: string;
  radius: number;
}

interface Pulse {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

export function HeroCryptoCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let rafId = 0;
    const pointer = { x: -9999, y: -9999, active: false };
    const pulses: Pulse[] = [];
    let nodes: Node[] = [];

    const initNodes = () => {
      const count = width < 640 ? 22 : 42;
      nodes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        glyph: GLYPHS[i % GLYPHS.length],
        radius: 1.8 + (i % 3) * 0.6,
      }));
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initNodes();
    };

    const onPointerMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active =
        pointer.x >= 0 && pointer.x <= width && pointer.y >= 0 && pointer.y <= height;
    };

    const onClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      if (cx >= 0 && cx <= width && cy >= 0 && cy <= height) {
        pulses.push({ x: cx, y: cy, r: 8, alpha: 0.65 });
      }
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('click', onClick);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const linkDist = width < 640 ? 115 : 145;

      // Update & draw lattice nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!prefersReduced) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0 || n.x > width) n.vx *= -1;
          if (n.y < 0 || n.y > height) n.vy *= -1;
        }

        // Subtle attraction toward cursor
        if (pointer.active) {
          const dx = pointer.x - n.x;
          const dy = pointer.y - n.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 170 && dist > 1) {
            n.x += (dx / dist) * 0.25;
            n.y += (dy / dist) * 0.25;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = `rgba(197, 155, 39, ${(1 - dist / 170) * 0.38})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        // Connect neighboring nodes
        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const d = Math.hypot(n.x - m.x, n.y - m.y);
          if (d < linkDist) {
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.strokeStyle = `rgba(20, 33, 61, ${(1 - d / linkDist) * 0.14})`;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }

        // Node dot + faint cryptographic glyph
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(197, 155, 39, 0.45)';
        ctx.fill();

        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(20, 33, 61, 0.24)';
        ctx.fillText(n.glyph, n.x + 6, n.y - 4);
      }

      // Expanding cryptographic verification ripples on click
      for (let p = pulses.length - 1; p >= 0; p--) {
        const pulse = pulses[p];
        pulse.r += 3.2;
        pulse.alpha *= 0.96;
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, pulse.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(197, 155, 39, ${pulse.alpha})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        if (pulse.alpha < 0.03) pulses.splice(p, 1);
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('click', onClick);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
