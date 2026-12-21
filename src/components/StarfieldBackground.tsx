import { useEffect, useRef } from 'react';

export type ThemeMode = 'dark' | 'light';

interface Star {
  x: number;
  y: number;
  z: number;
  radius: number;
  vx: number;
  vy: number;
  alpha: number;
  tint: string;
}

interface Streak {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

const DARK_TINTS = [
  '226, 232, 240', // soft white
  '147, 197, 253', // light blue
  '129, 140, 248', // soft indigo
];

const LIGHT_TINTS = [
  '37, 99, 235', // royal blue
  '79, 70, 229', // indigo
  '100, 116, 139', // slate
];

export function StarfieldBackground({ theme }: { theme: ThemeMode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const tints = theme === 'light' ? LIGHT_TINTS : DARK_TINTS;
    const streakRgb = theme === 'light' ? '59, 130, 246' : '147, 197, 253';
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animationId = 0;
    let width = 0;
    let height = 0;
    let stars: Star[] = [];
    let streaks: Streak[] = [];

    function initField() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(140, Math.max(60, Math.floor((width * height) / 14000)));
      stars = Array.from({ length: count }, () => {
        const z = 0.25 + Math.random() * 0.95;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          z,
          radius: 0.6 + z * 1.2,
          vx: (0.12 + z * 0.35) * (0.85 + Math.random() * 0.3),
          vy: -(0.04 + z * 0.12),
          alpha: theme === 'light' ? 0.2 + z * 0.42 : 0.18 + z * 0.52,
          tint: tints[Math.floor(Math.random() * tints.length)],
        };
      });
    }

    function maybeSpawnStreak() {
      if (streaks.length >= 7 || Math.random() > 0.035) return;
      streaks.push({
        x: Math.random() * width * 0.75 - 40,
        y: height * (0.15 + Math.random() * 0.8),
        len: 50 + Math.random() * 65,
        speed: 4.5 + Math.random() * 4,
        alpha: theme === 'light' ? 0.5 : 0.55,
      });
    }

    function drawFrame() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      for (const s of stars) {
        if (!reducedMotion) {
          s.x += s.vx;
          s.y += s.vy;
          if (s.x > width + 4) s.x = -4;
          if (s.y < -4) s.y = height + 4;
        }

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.tint}, ${s.alpha})`;
        ctx.fill();
      }

      if (!reducedMotion) {
        maybeSpawnStreak();
        for (let i = streaks.length - 1; i >= 0; i--) {
          const st = streaks[i];
          const dx = st.speed;
          const dy = -st.speed * 0.32;
          const grad = ctx.createLinearGradient(
            st.x,
            st.y,
            st.x - st.len,
            st.y + st.len * 0.32,
          );
          grad.addColorStop(0, `rgba(${streakRgb}, ${st.alpha})`);
          grad.addColorStop(1, 'rgba(99, 102, 241, 0)');

          ctx.beginPath();
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.25;
          ctx.moveTo(st.x, st.y);
          ctx.lineTo(st.x - st.len, st.y + st.len * 0.32);
          ctx.stroke();

          st.x += dx;
          st.y += dy;
          st.alpha -= 0.0055;

          if (st.alpha <= 0 || st.x > width + st.len || st.y < -st.len) {
            streaks.splice(i, 1);
          }
        }

        animationId = window.requestAnimationFrame(drawFrame);
      }
    }

    initField();
    drawFrame();

    window.addEventListener('resize', initField);
    return () => {
      window.removeEventListener('resize', initField);
      if (animationId) window.cancelAnimationFrame(animationId);
    };
  }, [theme]);

  return <canvas ref={canvasRef} className="tf-starfield" aria-hidden="true" />;
}
