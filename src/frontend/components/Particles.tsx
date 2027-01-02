import { useEffect, useRef, type CSSProperties } from 'react';
import './Particles.css';

const SHAPES = { circle: 0, square: 1, ring: 2, sparkle: 3 } as const;
const EFFECTS = { parallax: 0, repel: 1, attract: 2 } as const;
const DRIFTS = { none: 0, up: 1, down: 2, forward: 3 } as const;
const MAX_COUNT = 2000;
const DEPTH = 10;
const FOCAL = 1 / Math.tan((7.5 * Math.PI) / 180);
const NEAR = 0.1;
const FAR = 100;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const seeded = (seed: number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

interface ParticleSeed {
  x: number;
  y: number;
  z: number;
  r0: number;
  r1: number;
  r2: number;
  r3: number;
  color: string;
  ox: number;
  oy: number;
}

export interface ParticlesProps {
  particleCount?: number;
  particleSpread?: number;
  speed?: number;
  particleColors?: string[];
  moveParticlesOnHover?: boolean;
  particleHoverFactor?: number;
  alphaParticles?: boolean;
  particleBaseSize?: number;
  sizeRandomness?: number;
  cameraDistance?: number;
  disableRotation?: boolean;
  pixelRatio?: number;
  shape?: keyof typeof SHAPES;
  glow?: number;
  twinkle?: number;
  depthOfField?: number;
  connections?: boolean;
  connectionDistance?: number;
  hoverEffect?: keyof typeof EFFECTS;
  hoverRadius?: number;
  clickBurst?: boolean;
  drift?: keyof typeof DRIFTS;
  driftSpeed?: number;
  variation?: number;
  intro?: boolean;
  opacity?: number;
  lightMode?: boolean;
  paused?: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * Stable Canvas 2D particle background.
 * Replaces the WebGL2 renderer to eliminate CONTEXT_LOST_WEBGL GPU resets,
 * black flashes, and dropped dark-mode background layers across Chrome/Edge.
 */
const Particles = ({
  particleCount = 82,
  particleSpread = 10,
  speed = 0.08,
  particleColors = ['#38bdf8', '#22d3ee', '#818cf8'],
  moveParticlesOnHover = true,
  particleHoverFactor = 1,
  particleBaseSize = 140,
  sizeRandomness = 0.85,
  cameraDistance = 18,
  disableRotation = false,
  pixelRatio,
  glow = 0.4,
  twinkle = 0.15,
  variation = 0,
  opacity = 0.8,
  lightMode = false,
  paused = false,
  className = '',
  style,
}: ParticlesProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wakeRef = useRef<(() => void) | null>(null);

  const palette = (Array.isArray(particleColors) ? particleColors : [particleColors])
    .filter(Boolean)
    .map(String);

  const settings = {
    count: clamp(Math.round(particleCount), 1, MAX_COUNT),
    spread: Math.max(0.1, particleSpread),
    speed,
    colors: palette.length ? palette : ['#38bdf8'],
    mouse: moveParticlesOnHover,
    hoverFactor: Math.max(0, particleHoverFactor),
    size: Math.max(0, particleBaseSize),
    randomness: Math.max(0, sizeRandomness),
    camera: Math.max(1, cameraDistance),
    rotate: !disableRotation,
    dpr: pixelRatio,
    glow: Math.max(0, glow),
    twinkle: clamp(twinkle, 0, 1),
    variation: Math.max(0, Math.round(variation)),
    opacity: clamp(opacity, 0, 1),
    lightMode,
    paused,
  };

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!container || !canvas || !ctx) return undefined;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const view = { width: 1, height: 1, ratio: 1 };
    const pointer = { nx: 0, ny: 0, px: -9999, py: -9999, inside: false };
    const state = { clock: 0, spin: 0, offsetX: 0, offsetY: 0 };

    let cloudKey = '';
    let particles: ParticleSeed[] = [];
    let raf = 0;
    let last = 0;
    let visible = true;

    const rebuild = (s: typeof settings) => {
      const key = `${s.count}|${s.variation}|${s.colors.join(',')}|${s.lightMode ? 1 : 0}`;
      if (key === cloudKey) return;
      cloudKey = key;
      const next = seeded(s.variation * 7919 + 1);
      const list: ParticleSeed[] = [];
      for (let i = 0; i < s.count; i++) {
        let x: number;
        let y: number;
        let z: number;
        let len: number;
        do {
          x = next() * 2 - 1;
          y = next() * 2 - 1;
          z = next() * 2 - 1;
          len = x * x + y * y + z * z;
        } while (len > 1 || len === 0);
        const r = Math.cbrt(next());
        list.push({
          x: x * r,
          y: y * r,
          z: z * r,
          r0: next(),
          r1: next(),
          r2: next(),
          r3: next(),
          color: s.colors[Math.floor(next() * s.colors.length)],
          ox: 0,
          oy: 0,
        });
      }
      particles = list;
    };

    const draw = () => {
      const s = settingsRef.current;
      rebuild(s);

      ctx.setTransform(view.ratio, 0, 0, view.ratio, 0, 0);
      ctx.clearRect(0, 0, view.width, view.height);

      const elapsed = state.clock * 1000;
      const rx = s.rotate ? Math.sin(elapsed * 0.0002) * 0.1 : 0;
      const ry = s.rotate ? Math.cos(elapsed * 0.0005) * 0.15 : 0;
      const rz = s.rotate ? state.spin : 0;
      const sx = Math.sin(rx);
      const cx = Math.cos(rx);
      const sy = Math.sin(ry);
      const cy = Math.cos(ry);
      const sz = Math.sin(rz);
      const cz = Math.cos(rz);
      const m0 = cy * cz + sy * sx * sz;
      const m1 = cx * sz;
      const m2 = -sy * cz + cy * sx * sz;
      const m3 = -cy * sz + sy * sx * cz;
      const m4 = cx * cz;
      const m5 = sy * sz + cy * sx * cz;
      const m6 = sy * cx;
      const m7 = -sx;
      const m8 = cy * cx;

      const aspect = view.width / Math.max(1, view.height);
      const time = state.clock;
      const glowScale = s.lightMode ? s.glow * 0.35 : s.glow;
      const projected: Array<{ x: number; y: number; r: number; alpha: number; color: string; kind: number }> = [];

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const px = p.x * s.spread;
        const py = p.y * s.spread;
        const pz = p.z * s.spread * DEPTH;
        const bobX = Math.sin(time * p.r2 + 6.28 * p.r3) * (0.1 + 1.4 * p.r0);
        const bobY = Math.sin(time * p.r1 + 6.28 * p.r0) * (0.1 + 1.4 * p.r3);
        const bobZ = Math.sin(time * p.r3 + 6.28 * p.r1) * (0.1 + 1.4 * p.r2);
        const wx = m0 * px + m3 * py + m6 * pz + state.offsetX + bobX;
        const wy = m1 * px + m4 * py + m7 * pz + state.offsetY + bobY;
        const wz = m2 * px + m5 * py + m8 * pz + bobZ;
        const ahead = s.camera - wz;
        if (ahead < NEAR || ahead > FAR) continue;

        const dist = Math.hypot(wx, wy, ahead);
        const baseScreenX = ((wx * FOCAL) / aspect / ahead) * 0.5 * view.width + view.width * 0.5;
        const baseScreenY = ((wy * FOCAL) / ahead) * 0.5 * view.height + view.height * 0.5;
        const diameter = s.randomness <= 0
          ? s.size
          : (s.size * (1 + s.randomness * (p.r0 - 0.5))) / Math.max(1, dist);
        const radius = Math.max(1.2, diameter * 0.5);

        // Smooth mouse-repel (particles run away when the cursor approaches)
        if (s.mouse && pointer.inside && !reduce) {
          const curX = baseScreenX + p.ox;
          const curY = baseScreenY + p.oy;
          const dx = curX - pointer.px;
          const dy = curY - pointer.py;
          const distSq = dx * dx + dy * dy;
          const repelRadius = view.width < 520 ? 90 : 155;
          if (distSq > 0.01 && distSq < repelRadius * repelRadius) {
            const d = Math.sqrt(distSq);
            const force = (1 - d / repelRadius) * 18;
            p.ox += (dx / d) * force;
            p.oy += (dy / d) * force;
          }
        }
        p.ox *= 0.91;
        p.oy *= 0.91;
        if (Math.abs(p.ox) < 0.05) p.ox = 0;
        if (Math.abs(p.oy) < 0.05) p.oy = 0;

        // Keep particles always inside the visible viewport
        const margin = Math.max(6, radius + 2);
        const screenX = clamp(baseScreenX + p.ox, margin, Math.max(margin, view.width - margin));
        const screenY = clamp(baseScreenY + p.oy, margin, Math.max(margin, view.height - margin));

        const edge = clamp((ahead - 1) / 3, 0, 1);
        const far = clamp((FAR - ahead) / (FAR * 0.1), 0, 1);
        const twinkleWave =
          1 - s.twinkle * 0.6 * (0.5 + 0.5 * Math.sin(time * (6 + p.r1 * 14) + p.r3 * 40));
        const alpha = clamp(edge * far * twinkleWave * s.opacity * 0.8, 0, 1);
        if (alpha < 0.01) continue;

        // Kind: 0 = jewel orb (65%), 1 = delicate ring (20%), 2 = 4-point sparkle (15%)
        const kind = p.r3 > 0.85 ? 2 : p.r3 > 0.65 ? 1 : 0;
        projected.push({ x: screenX, y: screenY, r: radius, alpha, color: p.color, kind });
      }

      // Subtle depth wisps connecting very close neighbors
      const maxLinkDist = view.width < 520 ? 84 : 114;
      const maxLinkDistSq = maxLinkDist * maxLinkDist;
      ctx.lineWidth = 0.75;
      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        if (a.alpha < 0.16) continue;
        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          if (b.alpha < 0.16) continue;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq > maxLinkDistSq) continue;
          const falloff = 1 - Math.sqrt(distSq) / maxLinkDist;
          ctx.globalAlpha = falloff * Math.min(a.alpha, b.alpha) * (s.lightMode ? 0.16 : 0.22);
          ctx.strokeStyle = a.color;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      for (let i = 0; i < projected.length; i++) {
        const { x: screenX, y: screenY, r: radius, alpha, color, kind } = projected[i];

        // Soft outer glow halo
        if (glowScale > 0 && kind !== 1) {
          const haloRadius = radius * (kind === 2 ? 2.8 : 2.5);
          const grad = ctx.createRadialGradient(screenX, screenY, 0, screenX, screenY, haloRadius);
          grad.addColorStop(0, color);
          grad.addColorStop(0.35, color);
          grad.addColorStop(1, 'transparent');
          ctx.globalAlpha = alpha * Math.min(0.68, glowScale * 0.78);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(screenX, screenY, haloRadius, 0, Math.PI * 2);
          ctx.fill();
        }

        if (kind === 1) {
          // Delicate translucent bokeh ring
          ctx.globalAlpha = alpha * 0.72;
          ctx.strokeStyle = color;
          ctx.lineWidth = clamp(radius * 0.24, 0.85, 1.5);
          ctx.beginPath();
          ctx.arc(screenX, screenY, radius * 0.9, 0, Math.PI * 2);
          ctx.stroke();
        } else if (kind === 2) {
          // Crisp 4-point star sparkle
          const outer = radius * 1.35;
          const inner = radius * 0.34;
          ctx.globalAlpha = alpha * 0.92;
          ctx.fillStyle = s.lightMode ? color : '#e0f2fe';
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const rad = k % 2 === 0 ? outer : inner;
            const ang = (k * Math.PI) / 4;
            const sx = screenX + Math.cos(ang) * rad;
            const sy = screenY + Math.sin(ang) * rad;
            if (k === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          // Crisp glowing jewel orb with bright center glint
          ctx.globalAlpha = alpha;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(screenX, screenY, radius * 0.68, 0, Math.PI * 2);
          ctx.fill();

          if (!s.lightMode && radius > 1.8) {
            ctx.globalAlpha = alpha * 0.68;
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath();
            ctx.arc(screenX, screenY, radius * 0.28, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const s = settingsRef.current;
      const dt = last ? clamp((now - last) / 1000, 0.0005, 0.05) : 1 / 60;
      last = now;
      if (s.paused) {
        draw();
        last = 0;
        return;
      }
      const motion = reduce ? 0 : 1;
      const pace = dt * s.speed * motion;
      state.clock += pace;
      if (s.rotate) state.spin += pace * 0.6;

      const engaged = s.mouse && pointer.inside && !reduce;
      const follow = 1 - Math.exp(-dt / 0.35);
      const parallax = engaged ? s.hoverFactor : 0;
      state.offsetX += (-pointer.nx * parallax - state.offsetX) * follow;
      state.offsetY += (-pointer.ny * parallax - state.offsetY) * follow;

      draw();
      raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };

    const resize = () => {
      const s = settingsRef.current;
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      const ratio = Math.min(s.dpr || window.devicePixelRatio || 1, 2);
      view.width = width;
      view.height = height;
      view.ratio = ratio;
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      draw();
      wake();
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      pointer.px = x;
      pointer.py = y;
      pointer.inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
      pointer.nx = (x / Math.max(1, rect.width)) * 2 - 1;
      pointer.ny = -((y / Math.max(1, rect.height)) * 2 - 1);
      if (!settingsRef.current.paused) wake();
    };

    const onPointerLeave = () => {
      pointer.inside = false;
    };

    const onVisibility = () => {
      last = 0;
      wake();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    const intersection = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) {
        last = 0;
        wake();
      }
    });
    intersection.observe(container);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);
    resize();

    wakeRef.current = () => {
      if (!raf) draw();
      wake();
    };

    return () => {
      cancelAnimationFrame(raf);
      wakeRef.current = null;
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    wakeRef.current?.();
  });

  return (
    <div
      ref={containerRef}
      className={`particles-container${className ? ` ${className}` : ''}`}
      style={style}
    >
      <canvas ref={canvasRef} className="particles-canvas" aria-hidden="true" />
    </div>
  );
};

export default Particles;
