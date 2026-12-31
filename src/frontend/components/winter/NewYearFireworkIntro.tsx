import { useEffect, useRef } from 'react';
import { useActiveSeasonalTheme } from './seasonal/useSeasonalTheme';

let hasPlayedThisPageLoad = false;

interface IntroParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  sx: number;
  sy: number;
  size: number;
  colorIndex: number;
  phase: number;
  isYear: boolean;
  delay: number;
  alpha: number;
  driftVx: number;
  driftVy: number;
}

interface TrailDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
}

const DARK_PALETTE = ['#fde047', '#38bdf8', '#c084fc', '#f472b6', '#ffffff', '#facc15', '#22d3ee'];
const LIGHT_PALETTE = ['#d97706', '#0284c7', '#7c3aed', '#db2777', '#0f172a', '#ca8a04', '#0891b2'];

const PHASE_RISE_END = 600;
const PHASE_BURST_END = 1200;
const PHASE_FORM_END = 2000;
const PHASE_HOLD_END = 2800;
const PHASE_TOTAL_END = 3800;

function getCelebratedYear(date: Date): number {
  // During December celebrate the upcoming year; during January celebrate the current year.
  return date.getMonth() === 11 ? date.getFullYear() + 1 : date.getFullYear();
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function sampleYearTargets(yearText: string, viewWidth: number, viewHeight: number): Array<{ x: number; y: number }> {
  const offscreen = document.createElement('canvas');
  const maxWidth = Math.min(viewWidth * 0.72, 680);
  const fontSize = Math.max(68, Math.min(Math.round(maxWidth * 0.34), Math.round(viewHeight * 0.24), 190));
  const padX = Math.round(fontSize * 0.5);
  const padY = Math.round(fontSize * 0.4);
  offscreen.width = Math.max(120, Math.round(fontSize * yearText.length * 0.74 + padX * 2));
  offscreen.height = Math.max(80, Math.round(fontSize + padY * 2));

  const ctx = offscreen.getContext('2d');
  if (!ctx) return [];

  ctx.clearRect(0, 0, offscreen.width, offscreen.height);
  ctx.fillStyle = '#000';
  ctx.font = `800 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(yearText, offscreen.width / 2, offscreen.height / 2);

  const image = ctx.getImageData(0, 0, offscreen.width, offscreen.height).data;
  const step = Math.max(4, Math.round(fontSize / 26));
  const raw: Array<{ x: number; y: number }> = [];
  const centerX = viewWidth * 0.5;
  const centerY = viewHeight * 0.42;
  const offsetX = centerX - offscreen.width / 2;
  const offsetY = centerY - offscreen.height / 2;

  for (let y = 0; y < offscreen.height; y += step) {
    for (let x = 0; x < offscreen.width; x += step) {
      const alpha = image[(y * offscreen.width + x) * 4 + 3];
      if (alpha > 128) {
        raw.push({ x: offsetX + x, y: offsetY + y });
      }
    }
  }

  // Keep particle count bounded for smooth 60fps rendering across all viewports.
  const maxYearParticles = 540;
  if (raw.length <= maxYearParticles) return raw;
  const stride = raw.length / maxYearParticles;
  const sampled: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < maxYearParticles; i++) {
    sampled.push(raw[Math.floor(i * stride)]);
  }
  return sampled;
}

export default function NewYearFireworkIntro({ enabled = true }: { enabled?: boolean }) {
  const activeTheme = useActiveSeasonalTheme(undefined, enabled);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!enabled || startedRef.current || hasPlayedThisPageLoad) return undefined;
    if (!activeTheme || activeTheme.id !== 'new-year') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    startedRef.current = true;
    hasPlayedThisPageLoad = true;

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.dataset.aquaNewYearIntro = 'true';
    canvas.style.position = 'fixed';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '1500';
    canvas.style.background = 'transparent';
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      canvas.remove();
      return undefined;
    }

    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(viewW * dpr));
      canvas.height = Math.max(1, Math.round(viewH * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const originX = viewW * 0.5;
    const originY = viewH * 0.42;
    const startY = viewH * 0.88;
    const yearText = String(getCelebratedYear(new Date()));
    const targets = sampleYearTargets(yearText, viewW, viewH);

    const particles: IntroParticle[] = [];
    const trail: TrailDot[] = [];

    // Year-forming particles start at the burst center and explode radially before converging.
    for (let i = 0; i < targets.length; i++) {
      const target = targets[i];
      const angle = Math.random() * Math.PI * 2;
      const speed = 75 + Math.random() * 210;
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        tx: target.x,
        ty: target.y,
        sx: originX,
        sy: originY,
        size: 1.5 + Math.random() * 1.4,
        colorIndex: i % DARK_PALETTE.length,
        phase: Math.random() * Math.PI * 2,
        isYear: true,
        delay: Math.random() * 0.14,
        alpha: 1,
        driftVx: (Math.random() - 0.5) * 90,
        driftVy: -20 + Math.random() * 75,
      });
    }

    // Secondary ambient firework sparks that continue drifting outward and fading.
    const ambientCount = 110;
    for (let i = 0; i < ambientCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 110 + Math.random() * 290;
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        tx: originX,
        ty: originY,
        sx: originX,
        sy: originY,
        size: 1.1 + Math.random() * 1.8,
        colorIndex: i % DARK_PALETTE.length,
        phase: Math.random() * Math.PI * 2,
        isYear: false,
        delay: 0,
        alpha: 0.95,
        driftVx: Math.cos(angle) * (40 + Math.random() * 70),
        driftVy: Math.sin(angle) * (40 + Math.random() * 70) + 35,
      });
    }

    let rafId = 0;
    let disposed = false;
    let startTime = 0;
    let lastTime = 0;
    let capturedBurstPositions = false;

    const onResize = () => {
      resize();
    };
    window.addEventListener('resize', onResize, { passive: true });

    const cleanup = () => {
      if (disposed) return;
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      canvas.remove();
    };

    const drawSparkDot = (x: number, y: number, r: number, color: string, alpha: number) => {
      ctx.globalAlpha = alpha * 0.28;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    const tick = (now: number) => {
      if (disposed) return;
      if (!startTime) {
        startTime = now;
        lastTime = now;
      }
      const elapsed = now - startTime;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (elapsed >= PHASE_TOTAL_END) {
        cleanup();
        return;
      }

      const isDark = document.documentElement.classList.contains('dark');
      const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;
      const sparkHeadColor = isDark ? '#fffbeb' : '#d97706';
      const trailColor = isDark ? '#fde047' : '#f59e0b';

      ctx.clearRect(0, 0, viewW, viewH);

      if (elapsed < PHASE_RISE_END) {
        const p = elapsed / PHASE_RISE_END;
        const eased = easeOutCubic(p);
        const y = startY + (originY - startY) * eased;
        const x = originX + Math.sin(p * Math.PI * 2) * 3;
        const size = 2.2 + p * 2.8;

        // Emit short golden trail sparks.
        for (let i = 0; i < 2; i++) {
          trail.push({
            x: x + (Math.random() - 0.5) * 4,
            y: y + Math.random() * 4,
            vx: (Math.random() - 0.5) * 26,
            vy: 30 + Math.random() * 55,
            size: 1.0 + Math.random() * 1.4,
            life: 0,
            maxLife: 0.22 + Math.random() * 0.16,
          });
        }

        for (let i = trail.length - 1; i >= 0; i--) {
          const dot = trail[i];
          dot.life += dt;
          if (dot.life >= dot.maxLife) {
            trail.splice(i, 1);
            continue;
          }
          dot.x += dot.vx * dt;
          dot.y += dot.vy * dt;
          const a = (1 - dot.life / dot.maxLife) * 0.85;
          drawSparkDot(dot.x, dot.y, dot.size, trailColor, a);
        }

        drawSparkDot(x, y, size, sparkHeadColor, 0.9 + p * 0.1);
      } else if (elapsed < PHASE_BURST_END) {
        const drag = Math.pow(0.24, dt);
        for (let i = 0; i < particles.length; i++) {
          const pt = particles[i];
          pt.vx *= drag;
          pt.vy *= drag;
          pt.vy += 45 * dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          const alpha = pt.isYear ? 0.95 : Math.max(0, 0.9 - ((elapsed - PHASE_RISE_END) / 1400));
          drawSparkDot(pt.x, pt.y, pt.size, palette[pt.colorIndex], alpha);
        }
      } else if (elapsed < PHASE_FORM_END) {
        if (!capturedBurstPositions) {
          capturedBurstPositions = true;
          for (let i = 0; i < particles.length; i++) {
            particles[i].sx = particles[i].x;
            particles[i].sy = particles[i].y;
          }
        }
        const formProgress = (elapsed - PHASE_BURST_END) / (PHASE_FORM_END - PHASE_BURST_END);
        for (let i = 0; i < particles.length; i++) {
          const pt = particles[i];
          if (pt.isYear) {
            const local = Math.min(1, Math.max(0, (formProgress - pt.delay) / (1 - pt.delay)));
            const e = easeInOutCubic(local);
            pt.x = pt.sx + (pt.tx - pt.sx) * e;
            pt.y = pt.sy + (pt.ty - pt.sy) * e;
            drawSparkDot(pt.x, pt.y, pt.size, palette[pt.colorIndex], 0.95);
          } else {
            pt.x += pt.driftVx * dt;
            pt.y += pt.driftVy * dt;
            const alpha = Math.max(0, 0.55 * (1 - formProgress));
            if (alpha > 0.02) drawSparkDot(pt.x, pt.y, pt.size, palette[pt.colorIndex], alpha);
          }
        }
      } else if (elapsed < PHASE_HOLD_END) {
        const t = elapsed / 1000;
        for (let i = 0; i < particles.length; i++) {
          const pt = particles[i];
          if (!pt.isYear) continue;
          const twinkle = 0.72 + 0.28 * Math.sin(t * 7.5 + pt.phase);
          drawSparkDot(pt.tx, pt.ty, pt.size * (0.9 + twinkle * 0.18), palette[pt.colorIndex], twinkle);
        }
      } else {
        const disperseProgress = (elapsed - PHASE_HOLD_END) / (PHASE_TOTAL_END - PHASE_HOLD_END);
        const fade = Math.max(0, 1 - disperseProgress);
        const gravity = 140;
        for (let i = 0; i < particles.length; i++) {
          const pt = particles[i];
          if (!pt.isYear) continue;
          if (pt.vx === 0 && pt.vy === 0) {
            pt.vx = pt.driftVx;
            pt.vy = pt.driftVy;
          }
          pt.vy += gravity * dt;
          pt.vx *= Math.pow(0.65, dt);
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          const alpha = fade * fade;
          if (alpha > 0.01) {
            drawSparkDot(pt.x, pt.y, pt.size * (0.7 + 0.3 * fade), palette[pt.colorIndex], alpha);
          }
        }
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return cleanup;
  }, [enabled, activeTheme]);

  return null;
}
