import type { WinterVariant } from './config';
import type { SeasonalEvent } from './seasonal/types';

interface Kite {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  accent: string;
  angle: number;
  spin: number;
  phase: number;
  tailWave: number;
  depth: number;
}

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  angle: number;
  spin: number;
  color: string;
  phase: number;
  alpha: number;
}

const KITE_PALETTE: ReadonlyArray<{ body: string; accent: string }> = [
  { body: '#f59e0b', accent: '#fef3c7' }, // turmeric yellow
  { body: '#ea580c', accent: '#ffedd5' }, // marigold orange
  { body: '#dc2626', accent: '#fee2e2' }, // vermilion
  { body: '#16a34a', accent: '#dcfce7' }, // sugarcane green
  { body: '#db2777', accent: '#fce7f3' }, // festive pink
  { body: '#2563eb', accent: '#dbeafe' }, // sky blue
  { body: '#7c3aed', accent: '#ede9fe' }, // royal purple
];

const PETAL_COLORS = ['#f59e0b', '#fb923c', '#f97316', '#facc15', '#dc2626'];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function createSankrantiScene(
  host: HTMLDivElement,
  canvas: HTMLCanvasElement,
  options: { variant: WinterVariant; event: SeasonalEvent },
): () => void {
  const { variant } = options;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return () => {};

  const motionQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  let reduced = Boolean(motionQuery?.matches);
  let width = 0;
  let height = 0;
  let dpr = 1;
  let frameId = 0;
  let lastTime = 0;
  let elapsed = 0;
  let disposed = false;

  const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
  const kites: Kite[] = [];
  const petals: Petal[] = [];

  // Greeting pill (pointer-events: none, never blocks interactions)
  const greeting = document.createElement('div');
  greeting.className = 'sankranti-greeting';
  greeting.setAttribute('aria-hidden', 'true');
  greeting.textContent = variant === 'popup'
    ? '🪁 Happy Sankranti'
    : '🪁 Happy Sankranti · సంక్రాంతి శుభాకాంక్షలు';
  greeting.style.position = 'absolute';
  greeting.style.top = variant === 'popup' ? '4px' : '6px';
  greeting.style.left = '50%';
  greeting.style.transform = 'translateX(-50%)';
  greeting.style.width = 'max-content';
  greeting.style.maxWidth = 'calc(100% - 16px)';
  greeting.style.padding = variant === 'popup' ? '2px 9px' : '3px 12px';
  greeting.style.borderRadius = '9999px';
  greeting.style.pointerEvents = 'none';
  greeting.style.userSelect = 'none';
  greeting.style.whiteSpace = 'nowrap';
  greeting.style.fontSize = variant === 'popup' ? '11px' : 'clamp(11px, 1.4vw, 13px)';
  greeting.style.fontWeight = '700';
  greeting.style.letterSpacing = '0.02em';
  greeting.style.lineHeight = '1.25';
  greeting.style.backdropFilter = 'blur(8px)';
  host.appendChild(greeting);

  const syncGreetingTheme = () => {
    const dark = document.body.classList.contains('dark');
    greeting.style.color = dark ? '#fef3c7' : '#9a3412';
    greeting.style.background = dark ? 'rgba(67, 20, 7, 0.72)' : 'rgba(255, 251, 235, 0.86)';
    greeting.style.border = dark ? '1px solid rgba(251, 191, 36, 0.35)' : '1px solid rgba(245, 158, 11, 0.45)';
    greeting.style.boxShadow = dark
      ? '0 2px 12px rgba(2, 6, 23, 0.45)'
      : '0 2px 10px rgba(180, 83, 9, 0.14)';
  };

  const spawnKite = (x?: number, y?: number, mini = false): Kite => {
    const palette = KITE_PALETTE[Math.floor(Math.random() * KITE_PALETTE.length)];
    const depth = 0.65 + Math.random() * 0.55;
    const baseSize = variant === 'popup' ? 11 : 16;
    return {
      x: x ?? Math.random() * Math.max(100, width),
      y: y ?? (0.1 + Math.random() * 0.55) * Math.max(100, height),
      vx: (10 + Math.random() * 14) * (Math.random() > 0.4 ? 1 : -1) * depth,
      vy: -3 + Math.random() * 6,
      size: (mini ? baseSize * 0.75 : baseSize) * depth,
      color: palette.body,
      accent: palette.accent,
      angle: (Math.random() - 0.5) * 0.35,
      spin: 0,
      phase: Math.random() * Math.PI * 2,
      tailWave: Math.random() * Math.PI * 2,
      depth,
    };
  };

  const spawnPetal = (randomY = true): Petal => ({
    x: Math.random() * Math.max(100, width),
    y: randomY ? Math.random() * Math.max(100, height) : -12,
    vx: -8 + Math.random() * 16,
    vy: 16 + Math.random() * 20,
    r: 2.2 + Math.random() * 2.2,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 2.2,
    color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
    phase: Math.random() * Math.PI * 2,
    alpha: 0.65 + Math.random() * 0.3,
  });

  const resize = () => {
    dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetKites = variant === 'popup' ? 2 : Math.min(8, Math.max(4, Math.floor(width / 220)));
    while (kites.length < targetKites) kites.push(spawnKite());
    while (kites.length > targetKites + 4) kites.pop();

    const targetPetals = variant === 'popup' ? 10 : Math.min(28, Math.max(14, Math.floor(width / 65)));
    while (petals.length < targetPetals) petals.push(spawnPetal(true));
    while (petals.length > targetPetals) petals.pop();
  };

  const drawKite = (k: Kite) => {
    const s = k.size;
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.rotate(k.angle);

    // Subtle curved string
    ctx.beginPath();
    ctx.moveTo(0, s * 0.25);
    ctx.quadraticCurveTo(
      -s * 0.9,
      s * 1.6,
      -s * 1.8 + Math.sin(elapsed * 2 + k.phase) * 4,
      s * 3.1,
    );
    ctx.strokeStyle = document.body.classList.contains('dark')
      ? 'rgba(255, 251, 235, 0.28)'
      : 'rgba(120, 53, 15, 0.22)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Flowing tail
    ctx.beginPath();
    ctx.moveTo(0, s * 0.95);
    for (let i = 1; i <= 5; i++) {
      const t = i / 5;
      const sway = Math.sin(elapsed * 5 + k.tailWave - i * 0.8) * (3 + t * 5);
      ctx.lineTo(sway, s * 0.95 + t * s * 1.6);
    }
    ctx.strokeStyle = k.color;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Diamond kite body
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.78, 0);
    ctx.lineTo(0, s);
    ctx.lineTo(-s * 0.78, 0);
    ctx.closePath();
    ctx.fillStyle = k.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Inner accent diamond
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.48);
    ctx.lineTo(s * 0.36, 0);
    ctx.lineTo(0, s * 0.48);
    ctx.lineTo(-s * 0.36, 0);
    ctx.closePath();
    ctx.fillStyle = k.accent;
    ctx.globalAlpha = 0.65;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Cross spars
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(0, s);
    ctx.moveTo(-s * 0.78, 0);
    ctx.lineTo(s * 0.78, 0);
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.32)';
    ctx.lineWidth = 0.7;
    ctx.stroke();

    ctx.restore();
  };

  const drawPetal = (p: Petal) => {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const step = (dt: number) => {
    elapsed += dt;
    const breeze = Math.sin(elapsed * 0.6) * 8;

    for (const k of kites) {
      if (pointer.active) {
        const dx = k.x - pointer.x;
        const dy = k.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 140 && dist > 1) {
          const force = (1 - dist / 140) * 90 * dt;
          k.vx += (dx / dist) * force + pointer.vx * 0.08 * dt;
          k.vy += (dy / dist) * force + pointer.vy * 0.08 * dt;
          k.spin += (Math.random() - 0.5) * 0.3 * dt;
        }
      }
      k.x += (k.vx + breeze * 0.35 * k.depth) * dt;
      k.y += (k.vy + Math.sin(elapsed * 1.6 + k.phase) * 9 * k.depth) * dt;
      k.angle = clamp(k.angle + k.spin, -0.45, 0.45);
      k.spin *= Math.exp(-3 * dt);
      k.vx += (Math.sign(k.vx || 1) * 12 * k.depth - k.vx) * 0.2 * dt;
      k.vy *= Math.exp(-0.8 * dt);

      if (k.x > width + 60) k.x = -50;
      if (k.x < -60) k.x = width + 50;
      if (k.y < -40) k.y = height * 0.25;
      if (k.y > height * 0.85) k.y = height * 0.2;
    }

    for (const p of petals) {
      if (pointer.active) {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 90 && dist > 1) {
          const push = (1 - dist / 90) * 120 * dt;
          p.vx += (dx / dist) * push;
          p.vy += (dy / dist) * push;
        }
      }
      p.x += (p.vx + Math.sin(elapsed * 1.4 + p.phase) * 10 + breeze * 0.5) * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      p.vx *= Math.exp(-1.5 * dt);
      if (p.vy < 14) p.vy += 20 * dt;

      if (p.y > height + 16) {
        p.y = -12;
        p.x = Math.random() * width;
      }
      if (p.x > width + 16) p.x = -12;
      if (p.x < -16) p.x = width + 12;
    }

    pointer.vx *= Math.exp(-8 * dt);
    pointer.vy *= Math.exp(-8 * dt);
  };

  const render = () => {
    ctx.clearRect(0, 0, width, height);
    for (const p of petals) drawPetal(p);
    for (const k of kites) drawKite(k);
  };

  const tick = (now: number) => {
    if (disposed || document.hidden || reduced) return;
    const dt = lastTime > 0 ? clamp((now - lastTime) / 1000, 0, 0.05) : 0.016;
    lastTime = now;
    syncGreetingTheme();
    step(dt);
    render();
    frameId = requestAnimationFrame(tick);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || reduced) return;
    if (pointer.active) {
      pointer.vx = e.clientX - pointer.x;
      pointer.vy = e.clientY - pointer.y;
    }
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
  };

  const onClick = (e: MouseEvent) => {
    if (reduced) return;
    const target = e.target as HTMLElement | null;
    if (target && target.closest('button, a, input, select, textarea, [role="button"]')) return;
    if (kites.length < 12) kites.push(spawnKite(e.clientX, e.clientY, true));
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    } else if (!reduced && !frameId) {
      lastTime = 0;
      frameId = requestAnimationFrame(tick);
    }
  };

  const onMotionChange = () => {
    reduced = Boolean(motionQuery?.matches);
    if (reduced) {
      cancelAnimationFrame(frameId);
      frameId = 0;
      render();
    } else if (!document.hidden && !frameId) {
      lastTime = 0;
      frameId = requestAnimationFrame(tick);
    }
  };

  resize();
  syncGreetingTheme();
  render();

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('click', onClick, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  motionQuery?.addEventListener('change', onMotionChange);

  if (!reduced && !document.hidden) {
    frameId = requestAnimationFrame(tick);
  }

  return () => {
    disposed = true;
    cancelAnimationFrame(frameId);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('click', onClick);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    motionQuery?.removeEventListener('change', onMotionChange);
    greeting.remove();
  };
}
