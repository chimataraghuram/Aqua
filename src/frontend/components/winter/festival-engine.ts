import type { WinterVariant } from './config';
import { clamp, mulberry32, TWO_PI } from './scene-shared';
import { drawFestivalTopGarland } from './seasonal/top-garland';
import type { FestivalId, SeasonalEvent } from './seasonal/types';

type Dispose = () => void;
type FallerShape = 'petal' | 'spark' | 'powder' | 'confetti' | 'marigold' | 'glow';

interface Faller {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  phase: number;
  sway: number;
  swayFreq: number;
  alpha: number;
  color: string;
  shape: FallerShape;
  depth: number;
  grow: number;
}

interface Kite {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  accent: string;
  angle: number;
  phase: number;
  tail: number;
  depth: number;
}

interface FireworkBurst {
  x: number;
  y: number;
  radius: number;
  age: number;
  duration: number;
  color: string;
  accents: string[];
  seed: number;
  soft: boolean;
}

interface Orb {
  x: number;
  y: number;
  vy: number;
  vx: number;
  r: number;
  phase: number;
  alpha: number;
  color: string;
}

interface ThemeRuntime {
  fallers: Faller[];
  kites: Kite[];
  bursts: FireworkBurst[];
  orbs: Orb[];
  nextBurstAt: number;
  rng: () => number;
}

const PALETTES = {
  newYear: ['#fbbf24', '#f59e0b', '#ef4444', '#22c55e', '#3b82f6', '#ec4899', '#a855f7', '#fef3c7'],
  gold: ['#fbbf24', '#fde68a', '#f59e0b', '#fcd34d', '#fff7d6'],
  petalsWarm: ['#f59e0b', '#fb923c', '#f97316', '#facc15', '#ef4444', '#fde68a'],
  petalsSaffron: ['#f97316', '#f59e0b', '#fbbf24', '#fde68a', '#fb7185', '#fff7ed'],
  petalsGreen: ['#facc15', '#fde68a', '#fb923c', '#f59e0b', '#fef9c3'],
  holi: ['#ec4899', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7', '#14b8a6'],
  shivaratri: ['#c4b5fd', '#a78bfa', '#93c5fd', '#e0e7ff', '#f0abfc'],
  janmashtami: ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#fde68a'],
  ganesh: ['#fb923c', '#f59e0b', '#fbbf24', '#fdba74'],
  diwali: ['#fbbf24', '#fde68a', '#f59e0b', '#fcd34d', '#fef3c7'],
} as const;

const pick = <T,>(items: readonly T[], rng: () => number): T =>
  items[Math.min(items.length - 1, Math.floor(rng() * items.length))];

function makeGlowSprite(color: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, color);
  gradient.addColorStop(0.35, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return canvas;
}

const glowCache = new Map<string, HTMLCanvasElement>();
const getGlowSprite = (color: string) => {
  let sprite = glowCache.get(color);
  if (!sprite) {
    sprite = makeGlowSprite(color);
    glowCache.set(color, sprite);
  }
  return sprite;
};

function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number,
  rotation = 0,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.16, -r * 0.16, r, 0);
  ctx.quadraticCurveTo(r * 0.16, r * 0.16, 0, r);
  ctx.quadraticCurveTo(-r * 0.16, r * 0.16, -r, 0);
  ctx.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r);
  ctx.fill();
  ctx.restore();
}

function drawPetal(ctx: CanvasRenderingContext2D, f: Faller, time: number) {
  const twinkle = f.shape === 'spark' ? 0.66 + 0.34 * Math.sin(time * 1.9 + f.phase) : 1;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.angle);
  ctx.globalAlpha *= clamp(f.alpha * twinkle, 0, 1);
  if (f.shape === 'spark') {
    drawStar(ctx, 0, 0, f.size, f.color, 1, time * 0.25 + f.phase);
  } else if (f.shape === 'confetti') {
    const flip = 0.35 + 0.65 * Math.abs(Math.cos(time * 2.4 + f.phase));
    ctx.scale(1, flip);
    ctx.fillStyle = f.color;
    ctx.fillRect(-f.size, -f.size * 0.42, f.size * 2, f.size * 0.84);
  } else if (f.shape === 'powder') {
    const sprite = getGlowSprite(f.color);
    ctx.globalAlpha *= 0.85;
    ctx.drawImage(sprite, -f.size, -f.size, f.size * 2, f.size * 2);
  } else if (f.shape === 'glow') {
    const sprite = getGlowSprite(f.color);
    ctx.drawImage(sprite, -f.size, -f.size, f.size * 2, f.size * 2);
  } else if (f.shape === 'marigold') {
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(0, 0, f.size * 0.55, 0, TWO_PI);
    ctx.fill();
    ctx.globalAlpha *= 0.55;
    ctx.fillStyle = '#fff7d6';
    ctx.beginPath();
    ctx.arc(-f.size * 0.16, -f.size * 0.16, f.size * 0.2, 0, TWO_PI);
    ctx.fill();
  } else {
    // Petal: paired soft ellipse with a lighter highlight.
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, f.size, f.size * 0.52, 0, 0, TWO_PI);
    ctx.fill();
    ctx.globalAlpha *= 0.4;
    ctx.fillStyle = '#fff8e7';
    ctx.beginPath();
    ctx.ellipse(-f.size * 0.25, -f.size * 0.14, f.size * 0.5, f.size * 0.22, 0, 0, TWO_PI);
    ctx.fill();
  }
  ctx.restore();
}

function drawKite(ctx: CanvasRenderingContext2D, k: Kite, time: number, dark: boolean) {
  const s = k.size;
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(k.angle);
  ctx.globalAlpha = 0.74 + k.depth * 0.22;

  // Gentle string curve trailing toward the lower corner.
  ctx.beginPath();
  ctx.moveTo(0, s * 0.3);
  ctx.bezierCurveTo(
    -s * 0.8,
    s * 1.5,
    s * 0.7 + Math.sin(time * 1.7 + k.phase) * 5,
    s * 2.4,
    -s * 1.7 + Math.sin(time * 1.2 + k.phase) * 7,
    s * 3.4,
  );
  ctx.strokeStyle = dark ? 'rgba(255,251,235,0.24)' : 'rgba(120,53,15,0.18)';
  ctx.lineWidth = 0.75;
  ctx.stroke();

  // Flowing tail with small ribbon bows.
  ctx.beginPath();
  ctx.moveTo(0, s * 0.92);
  for (let i = 1; i <= 6; i++) {
    const t = i / 6;
    const sway = Math.sin(time * 4.4 + k.tail - i * 0.72) * (3 + t * 5.5);
    ctx.lineTo(sway, s * 0.92 + t * s * 1.85);
  }
  ctx.strokeStyle = k.color;
  ctx.lineWidth = 1.35;
  ctx.stroke();

  for (let i = 2; i <= 5; i += 2) {
    const t = i / 6;
    const sway = Math.sin(time * 4.4 + k.tail - i * 0.72) * (3 + t * 5.5);
    const by = s * 0.92 + t * s * 1.85;
    ctx.fillStyle = k.accent;
    ctx.beginPath();
    ctx.moveTo(sway, by);
    ctx.lineTo(sway - s * 0.34, by - s * 0.2);
    ctx.lineTo(sway - s * 0.32, by + s * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sway, by);
    ctx.lineTo(sway + s * 0.34, by - s * 0.2);
    ctx.lineTo(sway + s * 0.32, by + s * 0.16);
    ctx.closePath();
    ctx.fill();
  }

  // Diamond kite body.
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.78, 0);
  ctx.lineTo(0, s);
  ctx.lineTo(-s * 0.78, 0);
  ctx.closePath();
  ctx.fillStyle = k.color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.62)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -s * 0.48);
  ctx.lineTo(s * 0.36, 0);
  ctx.lineTo(0, s * 0.48);
  ctx.lineTo(-s * 0.36, 0);
  ctx.closePath();
  ctx.fillStyle = k.accent;
  ctx.globalAlpha *= 0.68;
  ctx.fill();
  ctx.globalAlpha /= 0.68;

  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(0, s);
  ctx.moveTo(-s * 0.78, 0);
  ctx.lineTo(s * 0.78, 0);
  ctx.strokeStyle = 'rgba(120,53,15,0.28)';
  ctx.lineWidth = 0.65;
  ctx.stroke();
  ctx.restore();
}

function drawCrescent(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  angle: number,
  color = 'rgba(224, 231, 255, 0.72)',
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TWO_PI);
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(r * 0.42, -r * 0.18, r * 0.9, 0, TWO_PI);
  ctx.fill();
  ctx.restore();
}

function drawPeacockFeather(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  angle: number,
  sway: number,
  alpha: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + sway);
  ctx.globalAlpha *= alpha;

  // Stem.
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.06, length * 0.5, length * 0.16, length);
  ctx.strokeStyle = 'rgba(165, 243, 252, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Fine barbs.
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.26)';
  ctx.lineWidth = 0.7;
  for (let i = 1; i <= 8; i++) {
    const t = i / 9;
    const bx = length * 0.06 * t + length * 0.16 * t * t;
    const by = length * t;
    const spread = length * 0.12 * Math.sin(Math.PI * t);
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - spread, by + length * 0.05);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + spread, by + length * 0.05);
    ctx.stroke();
  }

  // Feather eye.
  const ex = length * 0.16;
  const ey = length;
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.ellipse(ex, ey, length * 0.14, length * 0.17, 0.25, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.ellipse(ex, ey, length * 0.105, length * 0.13, 0.25, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.ellipse(ex, ey, length * 0.068, length * 0.088, 0.25, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = '#172554';
  ctx.beginPath();
  ctx.ellipse(ex, ey, length * 0.032, length * 0.045, 0.25, 0, TWO_PI);
  ctx.fill();
  ctx.restore();
}

function drawRakhiThread(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  inset: number,
  side: 'left' | 'right',
  time: number,
  alpha: number,
) {
  const dir = side === 'left' ? 1 : -1;
  const anchorX = side === 'left' ? 0 : width;
  const endX = side === 'left' ? Math.min(width * 0.16, 104) : Math.max(width - Math.min(width * 0.16, 104), width - 104);
  const endY = Math.min(height * 0.2 + 24, 154) + inset;
  const sway = Math.sin(time * 1.15 + (side === 'left' ? 0 : 1.7)) * 3;
  const cpX = anchorX + dir * width * 0.16;
  const cpY = endY * 0.38;

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = side === 'left' ? '#f472b6' : '#fbbf24';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(anchorX, inset + 2);
  ctx.quadraticCurveTo(cpX, cpY, endX + sway, endY);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 0.55;
  ctx.stroke();

  // Rakhi medallion inspired by woven threads and flower petals.
  const cx = endX + sway;
  const cy = endY;
  const r = clamp(width * 0.022, 10, 16);
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(time * 0.8 + dir) * 0.12);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TWO_PI;
    ctx.fillStyle = i % 2 ? '#f59e0b' : '#ec4899';
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, r * 0.48, r * 0.28, a, 0, TWO_PI);
    ctx.fill();
  }
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = '#be123c';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.32, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath();
  ctx.arc(-r * 0.09, -r * 0.09, r * 0.12, 0, TWO_PI);
  ctx.fill();
  ctx.restore();
}

function drawLeafGarland(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  variant: WinterVariant,
  kind: 'mango' | 'marigold',
) {
  const swags = variant === 'popup' ? 2 : Math.max(2, Math.min(5, Math.round(width / 300)));
  const span = width / swags;
  const sag = kind === 'mango' ? clamp(height * 0.035, 14, 30) : clamp(height * 0.045, 16, 34);
  const step = kind === 'mango' ? 11 : 13;
  ctx.save();
  for (let s = 0; s < swags; s++) {
    const x0 = s * span;
    const x1 = Math.min(width, (s + 1) * span);
    for (let x = x0; x <= x1; x += step * 0.5) {
      const t = (x - x0) / Math.max(1, x1 - x0);
      const y = Math.sin(Math.PI * t) * sag + 2;
      if (x % (step * 2) < step) {
        // String
        ctx.strokeStyle = kind === 'mango' ? 'rgba(134, 239, 172, 0.45)' : 'rgba(253, 186, 116, 0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + step * 0.4, y + Math.sin(Math.PI * Math.min(1, t + 0.06)) * sag);
        ctx.stroke();
      }
      const sway = Math.sin(time * 1.1 + x * 0.03) * 0.7;
      if (kind === 'mango') {
        const leafIndex = Math.round(x / step);
        const green = leafIndex % 3 === 0 ? '#facc15' : leafIndex % 2 === 0 ? '#22c55e' : '#16a34a';
        ctx.fillStyle = green;
        ctx.globalAlpha = 0.82;
        ctx.beginPath();
        ctx.ellipse(x + sway, y + 5, 5.2, 2.2, 0.9, 0, TWO_PI);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x + 5 + sway, y + 3, 5, 2.1, -0.85, 0, TWO_PI);
        ctx.fill();
      } else {
        ctx.fillStyle = '#fb923c';
        ctx.globalAlpha = 0.86;
        ctx.beginPath();
        ctx.arc(x + sway, y + 5, 4.6, 0, TWO_PI);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(x + 5 + sway, y + 4, 4.1, 0, TWO_PI);
        ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.arc(x + sway - 1.4, y + 3.6, 1.3, 0, TWO_PI);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawDiyas(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, variant: WinterVariant) {
  const count = variant === 'popup' ? 1 : 2;
  const positions: Array<[number, number, number]> = [];
  for (let i = 0; i < count; i++) {
    positions.push([24 + i * 34, height - 20 - (i % 2) * 10, 1 - i * 0.12]);
    positions.push([width - 24 - i * 34, height - 20 - (i % 2) * 10, 1 - i * 0.12]);
  }
  for (const [x, y, scale] of positions) {
    const flicker = 0.82 + 0.18 * Math.sin(time * 6.4 + x * 0.3);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const halo = getGlowSprite('rgba(251,191,36,0.85)');
    ctx.globalAlpha = 0.22 * flicker;
    ctx.drawImage(halo, -54, -78, 108, 108);
    ctx.globalAlpha = 1;

    // Clay diya bowl.
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.ellipse(0, 2, 12, 5, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.ellipse(0, 1, 12, 3.2, 0, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.2, 1.5, 0, 0, TWO_PI);
    ctx.fill();

    // Flame.
    const tip = -14 - flicker * 2;
    const gradient = ctx.createLinearGradient(0, tip, 0, 0);
    gradient.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    gradient.addColorStop(0.55, 'rgba(251, 146, 60, 0.92)');
    gradient.addColorStop(1, 'rgba(239, 68, 68, 0.5)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(0, tip);
    ctx.quadraticCurveTo(5.4, -5, 2.6, 0);
    ctx.quadraticCurveTo(0, 1.8, -2.6, 0);
    ctx.quadraticCurveTo(-5.4, -5, 0, tip);
    ctx.fill();
    ctx.restore();
  }
}

function drawStringLights(ctx: CanvasRenderingContext2D, width: number, variant: WinterVariant, time: number) {
  const bulbs = variant === 'popup' ? 8 : 16;
  const span = width / bulbs;
  const sag = variant === 'popup' ? 10 : 14;
  const colors = ['#fbbf24', '#ef4444', '#22c55e', '#38bdf8', '#f472b6'];
  ctx.save();
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.28)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let i = 0; i <= bulbs; i++) {
    const x = i * span;
    const y = Math.sin((i / bulbs) * Math.PI * 3) * 2 + sag * (i % 2 ? 0.25 : 1);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = 0; i < bulbs; i++) {
    const x = (i + 0.5) * span;
    const y = sag * (i % 2 ? 0.25 : 1) + 4;
    const color = colors[i % colors.length];
    const twinkle = 0.55 + 0.45 * Math.sin(time * 1.6 + i * 1.7);
    ctx.globalAlpha = 0.35 + 0.3 * twinkle;
    const halo = getGlowSprite(color);
    ctx.drawImage(halo, x - 11, y - 11, 22, 22);
    ctx.globalAlpha = 0.75 + 0.25 * twinkle;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 1.9, 0, TWO_PI);
    ctx.fill();
  }
  ctx.restore();
}

function drawModak(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, flip: boolean) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.15);
  ctx.bezierCurveTo(r * 0.85, -r * 0.55, r * 0.95, r * 0.35, 0, r * 0.6);
  ctx.bezierCurveTo(-r * 0.95, r * 0.35, -r * 0.85, -r * 0.55, 0, -r * 1.15);
  ctx.fill();
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.5)';
  ctx.lineWidth = 0.7;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * r * 0.18, -r * 1.02);
    ctx.quadraticCurveTo(i * r * 0.3, -r * 0.1, i * r * 0.12, r * 0.54);
    ctx.stroke();
  }
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.ellipse(0, -r * 1.08, r * 0.18, r * 0.12, 0, 0, TWO_PI);
  ctx.fill();
  ctx.restore();
}

function drawJasmineToran(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  variant: WinterVariant,
) {
  const swags = variant === 'popup' ? 2 : Math.max(2, Math.min(5, Math.round(width / 300)));
  const span = width / swags;
  const sag = clamp(height * 0.032, 13, 26);
  const step = 18;
  ctx.save();
  ctx.globalAlpha = 0.86;
  for (let s = 0; s < swags; s++) {
    const x0 = s * span;
    const x1 = Math.min(width, (s + 1) * span);
    ctx.strokeStyle = 'rgba(180, 83, 9, 0.36)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 4) {
      const t = (x - x0) / Math.max(1, x1 - x0);
      const y = Math.sin(Math.PI * t) * sag + 3 + Math.sin(time * 1.05 + x * 0.04) * 0.55;
      if (x === x0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    let index = 0;
    for (let x = x0 + 9; x < x1 - 4; x += step) {
      const t = (x - x0) / Math.max(1, x1 - x0);
      const y = Math.sin(Math.PI * t) * sag + 6 + Math.sin(time * 1.05 + x * 0.04) * 0.55;
      ctx.save();
      if (index % 2 === 0) {
        ctx.globalAlpha = 0.7;
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.ellipse(x - 4, y + 3, 4.8, 1.7, -0.62, 0, TWO_PI);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x + 4, y + 4, 4.4, 1.6, 0.68, 0, TWO_PI);
        ctx.fill();
      }
      const px = x + (index % 3 === 0 ? 2.5 : 0);
      const py = y - 1;
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = '#fffdf5';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * TWO_PI + index * 0.37;
        ctx.beginPath();
        ctx.ellipse(px + Math.cos(a) * 2.5, py + Math.sin(a) * 2.5, 2.35, 1.5, a, 0, TWO_PI);
        ctx.fill();
      }
      ctx.fillStyle = index % 4 === 0 ? '#fbbf24' : '#fde68a';
      ctx.beginPath();
      ctx.arc(px, py, 1.45, 0, TWO_PI);
      ctx.fill();
      if (index % 4 === 2) {
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.ellipse(px + 1, py + 5.5, 3.2, 2.2, 0.4, 0, TWO_PI);
        ctx.fill();
      }
      ctx.restore();
      index++;
    }
  }
  ctx.restore();
}

function drawBowEmblem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle: number,
  alpha: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha *= alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = Math.max(1.4, size * 0.14);
  ctx.beginPath();
  ctx.moveTo(-size, -size * 0.24);
  ctx.quadraticCurveTo(-size * 0.46, -size * 0.95, 0, 0);
  ctx.quadraticCurveTo(size * 0.46, -size * 0.95, size, -size * 0.24);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
  ctx.lineWidth = Math.max(0.7, size * 0.06);
  ctx.beginPath();
  ctx.moveTo(-size, -size * 0.24);
  ctx.lineTo(0, size * 0.72);
  ctx.lineTo(size, -size * 0.24);
  ctx.stroke();

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = Math.max(1.1, size * 0.1);
  ctx.beginPath();
  ctx.moveTo(-size * 0.82, size * 0.58);
  ctx.lineTo(size * 0.82, -size * 0.52);
  ctx.stroke();

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(size * 0.98, -size * 0.66);
  ctx.lineTo(size * 0.66, -size * 0.5);
  ctx.lineTo(size * 0.84, -size * 0.22);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = Math.max(0.8, size * 0.07);
  ctx.beginPath();
  ctx.moveTo(-size * 0.78, size * 0.56);
  ctx.lineTo(-size * 0.98, size * 0.48);
  ctx.moveTo(-size * 0.78, size * 0.56);
  ctx.lineTo(-size * 0.94, size * 0.72);
  ctx.stroke();

  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.22, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.1, 0, TWO_PI);
  ctx.fill();
  ctx.restore();
}

function drawDandiyaPair(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle: number,
  time: number,
  alpha: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.sin(time * 1.25 + x) * 0.025);
  ctx.globalAlpha *= alpha;
  ctx.lineCap = 'round';
  const drawStick = (lean: number, color: string, accent: string) => {
    ctx.save();
    ctx.rotate(lean);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2.4, size * 0.34);
    ctx.beginPath();
    ctx.moveTo(0, size * 0.45);
    ctx.lineTo(0, -size * 1.65);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1.3, size * 0.18);
    for (const t of [0.32, 0.68, 1.04]) {
      const bandY = size * 0.45 - t * size * 2.1;
      ctx.beginPath();
      ctx.moveTo(-size * 0.17, bandY);
      ctx.lineTo(size * 0.17, bandY);
      ctx.stroke();
    }
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, -size * 1.78, size * 0.21, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, -size * 1.78, size * 0.1, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  };
  drawStick(-0.46, '#e11d48', '#fbbf24');
  drawStick(0.46, '#2563eb', '#fde68a');
  ctx.restore();
}

function drawDussehraToran(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  variant: WinterVariant,
) {
  const swags = variant === 'popup' ? 2 : Math.max(2, Math.min(5, Math.round(width / 300)));
  const span = width / swags;
  const sag = clamp(height * 0.038, 15, 29);
  const step = 16;
  ctx.save();
  ctx.globalAlpha = 0.88;
  for (let s = 0; s < swags; s++) {
    const x0 = s * span;
    const x1 = Math.min(width, (s + 1) * span);
    ctx.strokeStyle = 'rgba(146, 64, 14, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 4) {
      const t = (x - x0) / Math.max(1, x1 - x0);
      const y = Math.sin(Math.PI * t) * sag + 3 + Math.sin(time * 0.95 + x * 0.035) * 0.5;
      if (x === x0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    let index = 0;
    for (let x = x0 + 9; x < x1 - 3; x += step) {
      const t = (x - x0) / Math.max(1, x1 - x0);
      const y = Math.sin(Math.PI * t) * sag + 5 + Math.sin(time * 0.95 + x * 0.035) * 0.5;
      ctx.save();
      if (index % 3 === 0) {
        ctx.globalAlpha = 0.68;
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.ellipse(x + 4, y + 4, 4.8, 1.7, 0.58, 0, TWO_PI);
        ctx.fill();
      }
      if (index % 2 === 0) {
        const petal = index % 4 === 0 ? '#fb923c' : '#f59e0b';
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = petal;
        for (let p = 0; p < 6; p++) {
          const a = (p / 6) * TWO_PI;
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * 3.1, y + 1 + Math.sin(a) * 3.1, 2.1, 0, TWO_PI);
          ctx.fill();
        }
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(x, y + 1, 1.7, 0, TWO_PI);
        ctx.fill();
      }
      if (index % 3 === 1) {
        ctx.globalAlpha = 0.78;
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y + 3);
        ctx.lineTo(x + Math.sin(time * 1.1 + x) * 0.9, y + 10);
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(x + Math.sin(time * 1.1 + x) * 0.9, y + 11, 1.7, 0, TWO_PI);
        ctx.fill();
      }
      ctx.restore();
      index++;
    }
  }
  ctx.restore();
}

function drawVictoryTorch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  time: number,
  alpha: number,
) {
  const flicker = 0.86 + 0.14 * Math.sin(time * 5.6 + x * 0.3);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= alpha;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = Math.max(2.4, size * 0.26);
  ctx.beginPath();
  ctx.moveTo(0, size * 1.45);
  ctx.lineTo(0, size * 0.28);
  ctx.stroke();
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.2, size * 0.5, size * 0.22, 0, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.13, size * 0.38, size * 0.11, 0, 0, TWO_PI);
  ctx.fill();

  const tip = -size * (1.1 + flicker * 0.28);
  const flame = ctx.createLinearGradient(0, tip, 0, size * 0.15);
  flame.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
  flame.addColorStop(0.55, 'rgba(251, 146, 60, 0.9)');
  flame.addColorStop(1, 'rgba(239, 68, 68, 0.48)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(0, tip);
  ctx.quadraticCurveTo(size * 0.46, -size * 0.35, size * 0.24, size * 0.12);
  ctx.quadraticCurveTo(0, size * 0.25, -size * 0.24, size * 0.12);
  ctx.quadraticCurveTo(-size * 0.46, -size * 0.35, 0, tip);
  ctx.fill();
  ctx.fillStyle = 'rgba(254, 249, 195, 0.72)';
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.18, size * 0.11, size * 0.46, 0, 0, TWO_PI);
  ctx.fill();
  ctx.restore();
}

function drawTricolorBunting(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  variant: WinterVariant,
  tone: 'republic' | 'independence',
) {
  const isPopup = variant === 'popup';
  const swags = isPopup ? 2 : Math.max(2, Math.min(5, Math.round(width / 320)));
  const span = width / swags;
  const sag = isPopup ? 12 : clamp(height * 0.03, 12, 24);
  // Keep the bunting anchored along the top edge on both surfaces so every
  // festival shares the same top-decoration language in the popup as well.
  const baseY = 2;
  const colors = tone === 'republic'
    ? ['#f97316', '#f8fafc', '#16a34a', '#38bdf8']
    : ['#f97316', '#f8fafc', '#16a34a', '#fbbf24'];
  ctx.save();
  for (let s = 0; s < swags; s++) {
    const x0 = s * span;
    const x1 = Math.min(width, (s + 1) * span);
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.38)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 4) {
      const t = (x - x0) / Math.max(1, x1 - x0);
      const y = Math.sin(Math.PI * t) * sag + baseY + Math.sin(time * 0.9 + x * 0.03) * 0.4;
      if (x === x0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    let index = 0;
    for (let x = x0 + 14; x < x1 - 8; x += 26) {
      const t = (x - x0) / Math.max(1, x1 - x0);
      const y = Math.sin(Math.PI * t) * sag + baseY;
      const color = colors[index % colors.length];
      ctx.globalAlpha = isPopup ? 0.8 : 0.72;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x - 7, y);
      ctx.lineTo(x + 7, y);
      ctx.lineTo(x + Math.sin(time * 1.1 + x * 0.05) * 1.2, y + 12);
      ctx.closePath();
      ctx.fill();
      if (color === '#f8fafc') {
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
      index += 1;
    }
  }
  ctx.restore();
}

function drawEidLanterns(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  variant: WinterVariant,
) {
  const drawLantern = (
    x: number,
    y: number,
    scale: number,
    alpha: number,
    glow: boolean,
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    if (glow) {
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
      halo.addColorStop(0, 'rgba(253, 224, 71, 0.36)');
      halo.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, TWO_PI);
      ctx.fill();
    }
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.5, 11, 0, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#14b8a6';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.2, 7.4, 0, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(-6, -13, 12, 3);
    ctx.fillRect(-5, 10, 10, 3);
    ctx.strokeStyle = 'rgba(20, 184, 166, 0.6)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, -16, 2.8, Math.PI, TWO_PI);
    ctx.stroke();
    ctx.restore();
  };

  if (variant === 'popup') {
    const y = height - 62;
    const bob = Math.sin(time * 1.05) * 1.4;
    drawLantern(34, y + bob, 1.05, 0.82, true);
    drawLantern(width - 34, y - bob, 1.05, 0.82, true);
    const moonR = clamp(width * 0.03, 11, 17);
    drawCrescent(ctx, width / 2, height - 66, moonR, -0.2 + Math.sin(time * 0.3) * 0.04, 'rgba(253, 230, 138, 0.8)');
    return;
  }

  const inset = 28;
  const positions: Array<[number, number]> = [[inset, 0], [width - inset, 1]];
  for (const [x, phase] of positions) {
    const sway = Math.sin(time * 1.05 + phase * 1.6) * 2.2;
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = 'rgba(20, 184, 166, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + sway, 2);
    ctx.lineTo(x + sway * 0.5, 24);
    ctx.stroke();
    ctx.restore();
    drawLantern(x + sway * 0.5, 36, 1, 0.8, false);
  }
  const moonR = clamp(width * 0.024, 12, 22);
  drawCrescent(ctx, width * 0.13, height * 0.22, moonR, -0.25, 'rgba(253, 230, 138, 0.68)');
  drawCrescent(ctx, width * 0.87, height * 0.3, moonR * 0.8, 0.28, 'rgba(253, 230, 138, 0.58)');
}

function drawLotus(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alpha: number,
  time: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= alpha;
  ctx.rotate(Math.sin(time * 0.7 + x * 0.02) * 0.03);
  const petals = 7;
  for (let i = 0; i < petals; i += 1) {
    const a = -Math.PI * 0.92 + (i / (petals - 1)) * Math.PI * 0.84;
    const cx = Math.cos(a) * size * 0.52;
    const cy = Math.sin(a) * size * 0.52;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = i % 2 === 0 ? '#e879f9' : '#f0abfc';
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.22, size * 0.54, 0, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(0, -size * 0.18, size * 0.24, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(0, -size * 0.18, size * 0.12, 0, TWO_PI);
  ctx.fill();
  ctx.restore();
}

function drawPookalam(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  alpha: number,
  time: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= alpha;
  ctx.rotate(time * 0.04);
  const rings: Array<[number, string, number]> = [
    [1, '#f97316', 14],
    [0.74, '#facc15', 10],
    [0.5, '#22c55e', 8],
  ];
  for (const [scale, color, petals] of rings) {
    for (let i = 0; i < petals; i += 1) {
      const a = (i / petals) * TWO_PI;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(a) * radius * scale * 0.74,
        Math.sin(a) * radius * scale * 0.74,
        radius * scale * 0.2,
        radius * scale * 0.08,
        a,
        0,
        TWO_PI,
      );
      ctx.fill();
    }
  }
  ctx.fillStyle = '#fb7185';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.16, 0, TWO_PI);
  ctx.fill();
  ctx.restore();
}

function drawGovardhanHills(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  variant: WinterVariant,
) {
  const span = Math.min(width * (variant === 'popup' ? 0.34 : 0.24), variant === 'popup' ? 120 : 220);
  const layers: Array<[number, string, number]> = [
    [0.38, 'rgba(74, 222, 128, 0.16)', 0.9],
    [0.27, 'rgba(163, 230, 53, 0.18)', 1.2],
    [0.17, 'rgba(250, 204, 21, 0.16)', 1.5],
  ];
  const drawSide = (originX: number, dir: 1 | -1) => {
    ctx.save();
    ctx.translate(originX, height);
    ctx.scale(dir, 1);
    for (const [hScale, color, sway] of layers) {
      const hillHeight = clamp(height * hScale, 42, 170);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(
        span * 0.22,
        -hillHeight * 0.86,
        span * 0.62 + Math.sin(time * 0.35 + sway) * 2,
        -hillHeight,
        span,
        0,
      );
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };
  drawSide(0, 1);
  drawSide(width, -1);
}

function drawBalloons(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  variant: WinterVariant,
) {
  const scale = variant === 'popup' ? 0.72 : 1;
  const colors = ['#f472b6', '#38bdf8', '#facc15', '#4ade80'];
  const anchors: Array<[number, number, number]> = [
    [variant === 'popup' ? 24 : 38, height * 0.7, 0],
    [variant === 'popup' ? 42 : 66, height * 0.8, 1],
    [width - (variant === 'popup' ? 24 : 38), height * 0.68, 2],
    [width - (variant === 'popup' ? 42 : 66), height * 0.78, 3],
  ];
  ctx.save();
  for (const [x, y, i] of anchors) {
    const bob = Math.sin(time * 1.2 + i * 1.3) * 4;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(scale, scale);
    ctx.globalAlpha = 0.72;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.quadraticCurveTo(6, 28, -2, 42);
    ctx.stroke();
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 14.5, 0, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-3.4, -5, 2.6, 4, -0.4, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(-3, 14);
    ctx.lineTo(3, 14);
    ctx.lineTo(0, 18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawBhaiDoojTilak(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alpha: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = '#e11d48';
  ctx.lineWidth = Math.max(1.4, size * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -size * 0.12, size * 0.52, 0.16 * Math.PI, 0.84 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(0, size * 0.06, size * 0.22, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = '#e11d48';
  ctx.beginPath();
  ctx.arc(0, size * 0.06, size * 0.09, 0, TWO_PI);
  ctx.fill();
  ctx.restore();
}

function createRuntime(festival: FestivalId, variant: WinterVariant, width: number, height: number, reduced: boolean): ThemeRuntime {
  const rng = mulberry32(
    festival.split('').reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) >>> 0, 7) + (variant === 'popup' ? 91 : 17),
  );
  const popup = variant === 'popup';
  const area = Math.max(1, width * height);
  const count = (page: number, small: number, max: number) => {
    if (popup) return small;
    const scaled = Math.round((area / 1_000_000) * page + page * 0.45);
    return Math.max(small, Math.min(max, scaled));
  };

  const fallers: Faller[] = [];
  const kites: Kite[] = [];
  const bursts: FireworkBurst[] = [];
  const orbs: Orb[] = [];

  const addFaller = (options: Partial<Faller> & { color: string; shape: FallerShape }): Faller => {
    const depth = 0.55 + rng() * 0.55;
    const faller: Faller = {
      x: rng() * width,
      y: rng() * height,
      vx: 0,
      vy: 16 + rng() * 18,
      size: 3 + rng() * 2,
      angle: rng() * TWO_PI,
      spin: (rng() - 0.5) * 1.8,
      phase: rng() * TWO_PI,
      sway: 8 + rng() * 16,
      swayFreq: 0.6 + rng() * 1.1,
      alpha: 0.55 + rng() * 0.35,
      depth,
      grow: 1,
      ...options,
    };
    fallers.push(faller);
    return faller;
  };

  switch (festival) {
    case 'new-year': {
      const palette = PALETTES.newYear;
      const n = count(78, 26, 110);
      for (let i = 0; i < n; i++) {
        const confetti = i % 5 !== 0;
        addFaller({
          shape: confetti ? 'confetti' : 'spark',
          color: confetti ? pick(palette.slice(0, 7), rng) : pick(PALETTES.gold, rng),
          size: confetti ? 2.4 + rng() * 2.6 : 2.6 + rng() * 2.4,
          vy: confetti ? 24 + rng() * 30 : 6 + rng() * 8,
          vx: confetti ? -8 + rng() * 16 : 0,
          alpha: confetti ? 0.55 + rng() * 0.38 : 0.5 + rng() * 0.4,
          spin: (rng() - 0.5) * 3.1,
        });
      }
      break;
    }
    case 'sankranti': {
      const palette = [
        { body: '#f59e0b', accent: '#fef3c7' },
        { body: '#ea580c', accent: '#ffedd5' },
        { body: '#dc2626', accent: '#fee2e2' },
        { body: '#16a34a', accent: '#dcfce7' },
        { body: '#db2777', accent: '#fce7f3' },
        { body: '#2563eb', accent: '#dbeafe' },
        { body: '#7c3aed', accent: '#ede9fe' },
      ];
      const target = popup ? 2 : Math.max(4, Math.min(8, Math.floor(width / 220)));
      for (let i = 0; i < target; i++) {
        const edge = pick(palette, rng);
        const depth = 0.65 + rng() * 0.55;
        kites.push({
          x: width * (0.1 + rng() * 0.8),
          y: height * (0.12 + rng() * 0.48),
          vx: (10 + rng() * 13) * (rng() > 0.4 ? 1 : -1) * depth,
          vy: -3 + rng() * 6,
          size: (popup ? 10 : 15) * depth,
          color: edge.body,
          accent: edge.accent,
          angle: (rng() - 0.5) * 0.3,
          phase: rng() * TWO_PI,
          tail: rng() * TWO_PI,
          depth,
        });
      }
      const fallerCount = count(36, 12, 46);
      for (let i = 0; i < fallerCount; i++) {
        const isMarigold = i % 3 === 0;
        addFaller({
          shape: isMarigold ? 'marigold' : 'confetti',
          color: pick(isMarigold ? PALETTES.gold : ['#fbbf24', '#fb7185', '#38bdf8', '#4ade80', '#f97316'], rng),
          size: isMarigold ? 2.6 + rng() * 2.0 : 2.8 + rng() * 2.2,
          vy: 18 + rng() * 18,
          vx: -8 + rng() * 16,
          alpha: 0.65 + rng() * 0.28,
          spin: (rng() - 0.5) * 1.1,
        });
      }
      break;
    }
    case 'maha-shivaratri': {
      const n = count(34, 12, 48);
      for (let i = 0; i < n; i++) {
        const depth = 0.6 + rng() * 0.6;
        orbs.push({
          x: rng() * width,
          y: rng() * height,
          vy: -(5 + rng() * 10) * depth,
          vx: -3 + rng() * 6,
          r: 3 + rng() * 5,
          phase: rng() * TWO_PI,
          alpha: 0.35 + rng() * 0.35,
          color: pick(PALETTES.shivaratri, rng),
        });
      }
      const leafCount = count(30, 10, 40);
      for (let i = 0; i < leafCount; i++) {
        const isSpark = i % 4 === 0;
        addFaller({
          shape: isSpark ? 'spark' : 'petal',
          color: pick(isSpark ? ['#e2e8f0', '#cbd5e1', '#bae6fd'] : ['#86efac', '#4ade80', '#94a3b8', '#a7f3d0'], rng),
          size: isSpark ? 2.2 + rng() * 1.8 : 2.8 + rng() * 2.2,
          vy: isSpark ? 12 + rng() * 12 : 16 + rng() * 16,
          vx: -5 + rng() * 10,
          alpha: 0.58 + rng() * 0.3,
          spin: (rng() - 0.5) * 0.8,
        });
      }
      break;
    }
    case 'holi': {
      const palette = PALETTES.holi;
      const n = count(34, 14, 46);
      for (let i = 0; i < n; i++) {
        const edgeBias = i % 3 === 0;
        addFaller({
          shape: 'powder',
          color: pick(palette, rng),
          size: edgeBias ? 24 + rng() * 34 : 14 + rng() * 24,
          x: edgeBias ? (rng() < 0.5 ? rng() * width * 0.18 : width - rng() * width * 0.18) : rng() * width,
          y: rng() * height,
          vx: (rng() - 0.5) * 22,
          vy: -4 + rng() * 8,
          alpha: 0.12 + rng() * 0.12,
          sway: 12 + rng() * 20,
          swayFreq: 0.3 + rng() * 0.5,
          spin: (rng() - 0.5) * 0.3,
        });
      }
      const dropCount = count(42, 14, 54);
      for (let i = 0; i < dropCount; i++) {
        const isConfetti = i % 3 === 0;
        addFaller({
          shape: isConfetti ? 'confetti' : 'petal',
          color: pick(palette, rng),
          size: isConfetti ? 2.6 + rng() * 2.2 : 2.8 + rng() * 2.6,
          vy: 18 + rng() * 18,
          vx: -8 + rng() * 16,
          alpha: 0.62 + rng() * 0.28,
          spin: (rng() - 0.5) * 1.4,
        });
      }
      break;
    }
    case 'ugadi': {
      const n = count(54, 14, 64);
      for (let i = 0; i < n; i++) {
        const isMarigold = i % 7 === 0;
        addFaller({
          shape: isMarigold ? 'marigold' : 'petal',
          color: pick(isMarigold ? PALETTES.gold : PALETTES.petalsGreen, rng),
          size: isMarigold ? 2.6 + rng() * 2.0 : 3.4 + rng() * 3.0,
          vy: isMarigold ? 16 + rng() * 14 : 20 + rng() * 20,
          vx: -8 + rng() * 16,
          alpha: 0.72 + rng() * 0.24,
          spin: (rng() - 0.5) * 1.1,
        });
      }
      break;
    }
    case 'rama-navami': {
      const n = count(50, 13, 58);
      for (let i = 0; i < n; i++) {
        addFaller({
          shape: i % 6 === 0 ? 'spark' : 'petal',
          color: pick(i % 6 === 0 ? PALETTES.gold : PALETTES.petalsSaffron, rng),
          size: i % 6 === 0 ? 2.4 + rng() * 2 : 2.6 + rng() * 2.4,
          vy: i % 6 === 0 ? 5 + rng() * 6 : 17 + rng() * 17,
          vx: -6 + rng() * 12,
          alpha: 0.58 + rng() * 0.32,
        });
      }
      break;
    }
    case 'raksha-bandhan': {
      const n = count(44, 14, 54);
      for (let i = 0; i < n; i++) {
        const isSpark = i % 4 === 0;
        addFaller({
          shape: isSpark ? 'spark' : 'petal',
          color: pick(isSpark ? PALETTES.gold : ['#f43f5e', '#fb7185', '#fda4af', '#fbbf24'], rng),
          size: isSpark ? 2.4 + rng() * 2 : 2.6 + rng() * 2.2,
          vy: isSpark ? 14 + rng() * 12 : 16 + rng() * 16,
          vx: -6 + rng() * 12,
          alpha: 0.58 + rng() * 0.32,
          sway: 10 + rng() * 16,
          swayFreq: 0.4 + rng() * 0.8,
        });
      }
      break;
    }
    case 'janmashtami': {
      const n = count(44, 14, 54);
      for (let i = 0; i < n; i++) {
        const isSpark = i % 3 === 0;
        addFaller({
          shape: isSpark ? 'spark' : 'petal',
          color: pick(PALETTES.janmashtami, rng),
          size: isSpark ? 2.4 + rng() * 2.0 : 2.6 + rng() * 2.4,
          vy: isSpark ? 14 + rng() * 12 : 16 + rng() * 16,
          vx: -6 + rng() * 12,
          alpha: 0.56 + rng() * 0.32,
          sway: 12 + rng() * 18,
          swayFreq: 0.35 + rng() * 0.7,
        });
      }
      break;
    }
    case 'ganesh-chaturthi': {
      const n = count(44, 14, 54);
      for (let i = 0; i < n; i++) {
        const isSpark = i % 4 === 0;
        addFaller({
          shape: isSpark ? 'spark' : i % 2 === 0 ? 'marigold' : 'petal',
          color: pick(PALETTES.ganesh, rng),
          size: isSpark ? 2.4 + rng() * 2.0 : 2.8 + rng() * 2.2,
          vy: isSpark ? 14 + rng() * 12 : 17 + rng() * 16,
          vx: -6 + rng() * 12,
          alpha: 0.58 + rng() * 0.32,
          sway: 10 + rng() * 16,
          swayFreq: 0.4 + rng() * 0.8,
        });
      }
      break;
    }
    case 'navaratri':
    case 'dussehra': {
      const palette = [...PALETTES.petalsWarm, '#fbbf24'];
      const n = count(54, 14, 62);
      for (let i = 0; i < n; i++) {
        const spark = i % 5 === 0;
        addFaller({
          shape: spark ? 'spark' : 'petal',
          color: spark ? pick(PALETTES.gold, rng) : pick(palette, rng),
          size: spark ? 2.2 + rng() * 2 : 2.6 + rng() * 2.4,
          vy: spark ? 14 + rng() * 10 : 18 + rng() * 18,
          vx: spark ? -4 + rng() * 8 : -8 + rng() * 16,
          alpha: 0.56 + rng() * 0.36,
        });
      }
      break;
    }
    case 'diwali': {
      const n = count(58, 16, 68);
      for (let i = 0; i < n; i++) {
        const spark = i % 3 !== 0;
        addFaller({
          shape: spark ? 'spark' : 'petal',
          color: pick(PALETTES.diwali, rng),
          size: spark ? 2.2 + rng() * 2.2 : 2.6 + rng() * 2.2,
          vy: spark ? 14 + rng() * 14 : 16 + rng() * 15,
          vx: -6 + rng() * 12,
          alpha: 0.58 + rng() * 0.34,
          sway: 10 + rng() * 16,
          swayFreq: 0.4 + rng() * 0.75,
        });
      }
      break;
    }
    case 'republic-day':
    case 'independence-day':
    case 'children-day':
    case 'eid-ul-fitr':
    case 'buddha-purnima':
    case 'onam':
    case 'govardhan-puja':
    case 'bhai-dooj': {
      const palettes: Record<string, readonly string[]> = {
        'republic-day': ['#ff9933', '#f8fafc', '#138808', '#38bdf8'],
        'independence-day': ['#ff9933', '#f8fafc', '#138808', '#fbbf24'],
        'children-day': ['#f472b6', '#38bdf8', '#facc15', '#4ade80'],
        'eid-ul-fitr': ['#2dd4bf', '#facc15', '#fde68a'],
        'buddha-purnima': ['#c084fc', '#f0abfc', '#fbcfe8'],
        onam: ['#4ade80', '#facc15', '#fb923c'],
        'govardhan-puja': ['#4ade80', '#a3e635', '#facc15'],
        'bhai-dooj': ['#fb7185', '#f59e0b', '#fde68a'],
      };
      const palette = palettes[festival] ?? ['#4ade80', '#facc15', '#38bdf8'];
      const n = count(44, 14, 54);
      for (let i = 0; i < n; i++) {
        const shape: FallerShape =
          festival === 'children-day'
            ? i % 3 === 0 ? 'spark' : 'confetti'
            : festival === 'eid-ul-fitr'
              ? i % 2 === 0 ? 'spark' : 'petal'
              : festival === 'onam' || festival === 'govardhan-puja'
                ? i % 4 === 0 ? 'marigold' : 'petal'
                : i % 4 === 0 ? 'spark' : 'petal';
        addFaller({
          shape,
          color: pick(palette, rng),
          size: shape === 'spark' ? 2.2 + rng() * 2.0 : 2.6 + rng() * 2.4,
          vy: 16 + rng() * 16,
          vx: -6 + rng() * 12,
          alpha: 0.58 + rng() * 0.32,
          spin: (rng() - 0.5) * 1.2,
        });
      }
      break;
    }
    default:
      break;
  }

  return {
    fallers,
    kites,
    bursts,
    orbs,
    nextBurstAt: 1.2 + rng() * 1.8,
    rng,
  };
}

export function createFestivalScene(
  host: HTMLDivElement,
  canvas: HTMLCanvasElement,
  options: { variant: WinterVariant; event: SeasonalEvent },
): Dispose {
  const { variant, event } = options;
  const festival: FestivalId = (event.festival ?? 'new-year') as FestivalId;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return () => {};

  const motionQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  let reduced = event.accessibility.respectsReducedMotion && Boolean(motionQuery?.matches);
  const reducedHidden = () =>
    reduced && event.accessibility.reducedMotionMode === 'none';

  let width = 0;
  let height = 0;
  let dpr = 1;
  let frameId = 0;
  let staticFrameId = 0;
  let lastTime = 0;
  let elapsed = 0;
  let disposed = false;
  let running = false;

  let runtime = createRuntime(festival, variant, Math.max(1, window.innerWidth), Math.max(1, window.innerHeight), reduced);
  const dark = () => document.body.classList.contains('dark');
  const isPopup = variant === 'popup';

  const resize = (reset = false) => {
    const rect = host.getBoundingClientRect();
    const nextWidth = Math.max(1, rect.width > 0 ? rect.width : window.innerWidth);
    const nextHeight = Math.max(1, rect.height > 0 ? rect.height : window.innerHeight);
    const nextDpr = variant === 'popup' ? clamp(window.devicePixelRatio || 1, 1, 1.5) : 1;
    const changed = reset || Math.abs(nextWidth - width) > 0.5 || Math.abs(nextHeight - height) > 0.5 || nextDpr !== dpr;
    width = nextWidth;
    height = nextHeight;
    dpr = nextDpr;
    if (!changed) return;
    const pixelWidth = Math.max(1, Math.round(width * dpr));
    const pixelHeight = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reset) {
      runtime.bursts.length = 0;
      runtime = createRuntime(festival, variant, width, height, reduced);
    } else {
      for (const faller of runtime.fallers) {
        faller.x = clamp(faller.x, 0, width);
        faller.y = clamp(faller.y, -height * 0.4, height + 20);
      }
      for (const kite of runtime.kites) {
        kite.x = clamp(kite.x, 20, Math.max(20, width - 20));
        kite.y = clamp(kite.y, 20, Math.max(20, height * 0.7));
      }
      for (const orb of runtime.orbs) {
        orb.x = clamp(orb.x, 0, width);
        orb.y = clamp(orb.y, 0, height);
      }
    }
  };

  const surfaceCharmNodes: HTMLElement[] = [];
  const surfaceCleanupListeners: Array<() => void> = [];
  const respawnTimers: number[] = [];

  const INDIAN_FLAG_SVG =
    '<svg width="18" height="12" viewBox="0 0 24 16" aria-hidden="true" style="display:block;border-radius:2px;box-shadow:0 1px 2px rgba(0,0,0,0.3);">' +
    '<rect width="24" height="5.33" fill="#FF9933"/>' +
    '<rect y="5.33" width="24" height="5.34" fill="#FFFFFF"/>' +
    '<rect y="10.67" width="24" height="5.33" fill="#138808"/>' +
    '<circle cx="12" cy="8" r="2" fill="none" stroke="#000080" stroke-width="0.65"/>' +
    '<circle cx="12" cy="8" r="0.55" fill="#000080"/>' +
    '</svg>';

  const SURFACE_CHARM_ICONS: Record<string, readonly string[]> = {
    ugadi: ['🌿', '🥭', '🌼', '🍃'],
    sankranti: ['🪁', '🌾', '🌻', '🍯'],
    'maha-shivaratri': ['🔱', '🌙', '🍃', '✨'],
    holi: ['🎨', '🌸', '💜', '💛', '🩷', '🩵'],
    'rama-navami': ['🏹', '🌼', '🪷', '✨'],
    'raksha-bandhan': ['🧵', '🎀', '🌸', '✨'],
    janmashtami: ['🦚', '🪈', '🪷', '✨'],
    'ganesh-chaturthi': ['🌺', '🌼', '🪔', '🍬'],
    navaratri: ['🪔', '🌺', '✨', '🌼'],
    dussehra: ['🏹', '🌼', '🔥', '✨'],
    diwali: ['🪔', '✨', '🎆', '🌼'],
    'republic-day': ['FLAG_IN', '🟠', '⚪', '🟢', '✨'],
    'independence-day': ['FLAG_IN', '🪁', '🟠', '🟢', '✨'],
    'children-day': ['🎈', '🧸', '🎨', '⭐'],
    'eid-ul-fitr': ['🌙', '🏮', '⭐', '✨'],
    'buddha-purnima': ['🪷', '🌸', '🌕', '✨'],
    onam: ['🌼', '🚣', '🌸', '🌿'],
    'govardhan-puja': ['🏔️', '🌿', '🌼', '🌱'],
    'bhai-dooj': ['🪔', '🍬', '🌸', '✨'],
  };

  const mountSurfaceCharms = () => {
    const icons = SURFACE_CHARM_ICONS[festival];
    if (!icons || icons.length === 0) return;
    const targets = document.querySelectorAll<HTMLElement>(
      '.card, .uninstall-feedback-card, button.primary, .gh-connect-btn, .btn-primary, .uninstall-submit-btn, .uninstall-reinstall-btn',
    );
    let seed = 17 + festival.length * 31;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    targets.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width < 60 || r.height < 24) return;
      const computedPos = window.getComputedStyle(el).position;
      if (computedPos === 'static') {
        el.dataset.aquaCharmPos = 'static';
        el.style.position = 'relative';
      }
      const isCard = el.classList.contains('card') || el.classList.contains('uninstall-feedback-card');
      const countCharms = isCard
        ? Math.min(6, Math.max(3, Math.floor(r.width / 125)))
        : Math.min(2, Math.max(1, Math.floor(r.width / 120)));

      const localCharms: Array<{
        node: HTMLElement;
        baseTransform: string;
        brushOff: (dirX?: number, dirY?: number) => void;
      }> = [];

      for (let i = 0; i < countCharms; i++) {
        const frac = clamp((i + 0.5) / countCharms + (rand() - 0.5) * 0.14, 0.08, 0.92);
        const angle = (rand() - 0.5) * 26;
        const baseTransform = `translateX(-50%) rotate(${angle.toFixed(1)}deg)`;
        const symbol = icons[(i + Math.floor(rand() * icons.length)) % icons.length];

        const node = document.createElement('span');
        node.className = 'aqua-surface-charm';
        node.dataset.aquaSurfaceCharm = 'true';
        node.setAttribute('aria-hidden', 'true');
        node.style.top = isCard ? '-10px' : '-9px';
        node.style.left = `${(frac * 100).toFixed(1)}%`;
        node.style.fontSize = isCard ? `${(14 + rand() * 3).toFixed(1)}px` : `${(11 + rand() * 2).toFixed(1)}px`;
        node.style.transform = baseTransform;

        if (symbol === 'FLAG_IN') {
          node.innerHTML = INDIAN_FLAG_SVG;
        } else {
          node.textContent = symbol;
        }

        const brushOff = (dirX = (Math.random() - 0.5) * 2, dirY = 1) => {
          if (reduced || node.classList.contains('is-falling')) return;
          const pushX = clamp(dirX, -1.6, 1.6) * (28 + Math.random() * 28);
          const fallY = 78 + Math.random() * 58 + Math.max(0, dirY) * 18;
          const spin = (dirX >= 0 ? 1 : -1) * (120 + Math.random() * 190);
          node.classList.add('is-falling');
          node.style.transform = `translate(calc(-50% + ${pushX.toFixed(0)}px), ${fallY.toFixed(0)}px) rotate(${spin.toFixed(0)}deg) scale(0.85)`;
          const timer = window.setTimeout(() => {
            if (disposed) return;
            node.style.transition = 'none';
            node.classList.remove('is-falling');
            node.style.transform = baseTransform;
            node.style.opacity = '0';
            void node.offsetWidth;
            node.style.transition = '';
            node.style.opacity = '1';
          }, 3200 + Math.random() * 1400);
          respawnTimers.push(timer);
        };

        node.addEventListener('pointerenter', (ev) => {
          const rect = node.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const dx = ev.clientX < cx ? 1 : -1;
          brushOff(dx, 1);
        }, { passive: true });

        el.appendChild(node);
        surfaceCharmNodes.push(node);
        localCharms.push({ node, baseTransform, brushOff });
      }

      if (localCharms.length > 0 && !reduced) {
        let lastX = 0;
        let lastY = 0;
        let hasLast = false;
        const onPointerMove = (ev: PointerEvent) => {
          const dirX = hasLast ? clamp((ev.clientX - lastX) / 8, -1.5, 1.5) : 0;
          const dirY = hasLast ? clamp((ev.clientY - lastY) / 10, -0.5, 1.5) : 1;
          lastX = ev.clientX;
          lastY = ev.clientY;
          hasLast = true;
          for (const item of localCharms) {
            if (item.node.classList.contains('is-falling')) continue;
            const rect = item.node.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const dist = Math.hypot(ev.clientX - cx, ev.clientY - cy);
            if (dist < 34) {
              const push = dirX !== 0 ? dirX : ev.clientX < cx ? 1 : -1;
              item.brushOff(push, dirY);
            }
          }
        };
        el.addEventListener('pointermove', onPointerMove, { passive: true });
        surfaceCleanupListeners.push(() => el.removeEventListener('pointermove', onPointerMove));
      }
    });
  };

  mountSurfaceCharms();

  const spawnBurst = () => {
    const rng = runtime.rng;
    const soft = festival === 'diwali';
    const palette = soft ? PALETTES.diwali : [...PALETTES.gold, ...PALETTES.newYear.slice(0, 5)];
    const align = rng();
    const x = width * (align < 0.34 ? 0.12 + rng() * 0.16 : align < 0.68 ? 0.72 + rng() * 0.16 : 0.36 + rng() * 0.28);
    const y = height * (0.1 + rng() * 0.22);
    runtime.bursts.push({
      x,
      y,
      radius: (soft ? 26 + rng() * 22 : 32 + rng() * 34) * (isPopup ? 0.72 : 1),
      age: 0,
      duration: soft ? 1.9 + rng() * 0.8 : 1.25 + rng() * 0.65,
      color: pick(palette, rng),
      accents: [pick(palette, rng), pick(palette, rng)],
      seed: Math.floor(rng() * 0x7fffffff),
      soft,
    });
    if (runtime.bursts.length > 3) runtime.bursts.shift();
  };

  const drawBursts = (time: number) => {
    for (let i = runtime.bursts.length - 1; i >= 0; i--) {
      const burst = runtime.bursts[i];
      const progress = burst.age / burst.duration;
      if (progress >= 1) {
        runtime.bursts.splice(i, 1);
        continue;
      }
      const fade = Math.pow(1 - progress, 1.4);
      const rng = mulberry32(burst.seed);
      const sparkCount = burst.soft ? 16 : 22;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const ringGradient = getGlowSprite(burst.color);
      ctx.globalAlpha = (burst.soft ? 0.2 : 0.26) * fade;
      const glowSize = burst.radius * (0.9 + progress * 1.4);
      ctx.drawImage(ringGradient, burst.x - glowSize, burst.y - glowSize, glowSize * 2, glowSize * 2);
      for (let s = 0; s < sparkCount; s++) {
        const angle = (s / sparkCount) * TWO_PI + rng() * 0.16;
        const speed = 0.62 + rng() * 0.42;
        const dist = burst.radius * (0.25 + progress * 0.95) * speed;
        const px = burst.x + Math.cos(angle) * dist;
        const py = burst.y + Math.sin(angle) * dist + progress * progress * burst.radius * 0.3;
        const alpha = clamp(0.72 * fade, 0, 1);
        const color = s % 3 === 0 ? burst.color : burst.accents[s % burst.accents.length];
        drawStar(ctx, px, py, 1.35 + (s % 3) * 0.55, color, alpha, time * 0.4 + s);
      }
      ctx.restore();
    }
  };

  const updateFallers = (dt: number, time: number) => {
    const wind = Math.sin(time * 0.35) * 8;
    for (const f of runtime.fallers) {
      const sway = Math.sin(time * f.swayFreq + f.phase) * f.sway;
      if (f.shape === 'powder') {
        f.x += (f.vx + Math.cos(time * f.swayFreq + f.phase) * 10 + wind * 0.4) * dt;
        f.y += (f.vy + Math.sin(time * f.swayFreq * 0.8 + f.phase) * 8) * dt;
        if (f.x < -f.size * 1.4) f.x = width + f.size * 1.4;
        if (f.x > width + f.size * 1.4) f.x = -f.size * 1.4;
        if (f.y < -f.size * 1.5) f.y = height + f.size * 1.5;
        if (f.y > height + f.size * 1.5) f.y = -f.size * 1.5;
      } else {
        f.x += (f.vx + sway + wind * (0.35 + f.depth * 0.65)) * dt;
        f.y += Math.max(8, f.vy) * dt;
        f.angle += f.spin * dt;
        const pad = f.size + 10;
        if (f.y > height + pad) {
          f.y = -pad - runtime.rng() * 80;
          f.x = runtime.rng() * width;
        }
        if (f.x < -pad) f.x = width + pad;
        else if (f.x > width + pad) f.x = -pad;
      }
    }
  };

  const updateKites = (dt: number, time: number) => {
    const breeze = Math.sin(time * 0.6) * 8;
    for (const k of runtime.kites) {
      k.x += (k.vx + breeze * 0.35 * k.depth) * dt;
      k.y += (k.vy + Math.sin(time * 1.5 + k.phase) * 8 * k.depth) * dt;
      k.angle = clamp(k.angle + Math.sin(time * 1.2 + k.phase) * 0.12 * dt, -0.35, 0.35);
      k.vy *= Math.exp(-0.8 * dt);
      k.vx += (Math.sign(k.vx || 1) * 11 * k.depth - k.vx) * 0.2 * dt;
      if (k.vx > 0 && k.x > width + 60) k.x = -50;
      else if (k.vx < 0 && k.x < -60) k.x = width + 50;
      if (k.y < height * 0.06) k.y = height * 0.3;
      if (k.y > height * 0.72) k.y = height * 0.26;
    }
  };

  const updateOrbs = (dt: number, time: number) => {
    for (const o of runtime.orbs) {
      o.x += (o.vx + Math.sin(time * 0.7 + o.phase) * 9) * dt;
      o.y += o.vy * dt;
      if (o.y < -30) {
        o.y = height + 20;
        o.x = runtime.rng() * width;
      }
      if (o.x < -20) o.x = width + 20;
      else if (o.x > width + 20) o.x = -20;
    }
  };

  const renderFrame = (time: number) => {
    ctx.clearRect(0, 0, width, height);
    if (reducedHidden()) return;

    // Background motif layers drawn before particles so text stays legible.
    // Every festival without a dedicated toran/bunting gets the shared
    // full-width top swag so top decoration coverage is consistent.
    // On the dashboard ('page'), scroll the horizontal top garland away with
    // the navbar while keeping the left/right hanging bells and ambient layers fixed.
    const topScrollY = variant !== 'popup' ? (window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0) : 0;
    if (topScrollY < 200) {
      ctx.save();
      if (topScrollY) ctx.translate(0, -topScrollY);
      drawFestivalTopGarland(ctx, festival, width, height, time, variant);
      ctx.restore();
    }

    if (festival === 'sankranti') {
      // subtle rangoli-like corner dots
      ctx.save();
      ctx.globalAlpha = dark() ? 0.18 : 0.22;
      const r = clamp(width * 0.03, 18, 34);
      const drawCorner = (cx: number, cy: number, flipX: number, flipY: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(flipX, flipY);
        for (let ring = 0; ring < 3; ring++) {
          ctx.strokeStyle = ring % 2 ? '#fb923c' : '#fbbf24';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(0, 0, r * (0.4 + ring * 0.3), 0, TWO_PI);
          ctx.stroke();
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * TWO_PI;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * r * (0.4 + ring * 0.3), Math.sin(a) * r * (0.4 + ring * 0.3), 1.5, 0, TWO_PI);
            ctx.fillStyle = ring % 2 ? '#38bdf8' : '#f97316';
            ctx.fill();
          }
        }
        ctx.restore();
      };
      drawCorner(10, 10, 1, 1);
      drawCorner(width - 10, 10, -1, 1);
      drawCorner(10, height - 10, 1, -1);
      drawCorner(width - 10, height - 10, -1, -1);
      ctx.restore();
    }

    if (festival === 'maha-shivaratri') {
      const moonAlpha = dark() ? 0.62 : 0.5;
      const moons: Array<[number, number, number, number]> = [
        [width * 0.1, height * 0.16, clamp(width * 0.028, 14, 24), -0.2],
        [width * 0.9, height * 0.24, clamp(width * 0.022, 11, 19), 0.25],
      ];
      if (!isPopup) moons.push([width * 0.84, height * 0.78, 12, 0.4]);
      for (const [mx, my, mr, rot] of moons) {
        ctx.save();
        ctx.globalAlpha = moonAlpha;
        drawCrescent(ctx, mx, my, mr, rot + Math.sin(time * 0.3 + mx) * 0.05);
        ctx.restore();
      }
    }

    if (festival === 'ugadi' && topScrollY < 200) {
      ctx.save();
      if (topScrollY) ctx.translate(0, -topScrollY);
      drawLeafGarland(ctx, width, height, time, variant, 'mango');
      ctx.restore();
    }

    if (festival === 'ganesh-chaturthi') {
      if (topScrollY < 200) {
        ctx.save();
        if (topScrollY) ctx.translate(0, -topScrollY);
        drawLeafGarland(ctx, width, height, time, variant, 'marigold');
        ctx.restore();
      }
      drawModak(ctx, 26, height - 30, isPopup ? 7 : 10, false);
      drawModak(ctx, width - 30, height - 34, isPopup ? 7 : 10, true);
      if (!isPopup) {
        drawModak(ctx, 48, height - 22, 7, false);
        drawModak(ctx, width - 52, height - 24, 7, true);
      }
    }

    if (festival === 'rama-navami') {
      drawJasmineToran(ctx, width, height, time, variant);
      const bowSize = isPopup ? 12 : 18;
      const bowAlpha = dark() ? 0.38 : 0.34;
      drawBowEmblem(ctx, isPopup ? 22 : 34, height - (isPopup ? 22 : 30), bowSize, -0.35, bowAlpha);
      drawBowEmblem(ctx, width - (isPopup ? 22 : 34), height - (isPopup ? 22 : 30), bowSize, 0.35, bowAlpha);
    }

    if (festival === 'navaratri') {
      const dandiyaSize = isPopup ? 9 : 14;
      const dandiyaAlpha = dark() ? 0.54 : 0.46;
      drawDandiyaPair(ctx, isPopup ? 22 : 34, height - (isPopup ? 18 : 22), dandiyaSize, 0.26, time, dandiyaAlpha);
      drawDandiyaPair(ctx, width - (isPopup ? 22 : 34), height - (isPopup ? 18 : 22), dandiyaSize, -0.26, time + 0.8, dandiyaAlpha);
    }

    if (festival === 'dussehra') {
      drawDussehraToran(ctx, width, height, time, variant);
      const torchSize = isPopup ? 8 : 12;
      const torchAlpha = dark() ? 0.5 : 0.42;
      drawVictoryTorch(ctx, isPopup ? 22 : 34, height - (isPopup ? 14 : 18), torchSize, time, torchAlpha);
      drawVictoryTorch(ctx, width - (isPopup ? 22 : 34), height - (isPopup ? 14 : 18), torchSize, time + 0.9, torchAlpha);
    }

    if (festival === 'republic-day' || festival === 'independence-day') {
      drawTricolorBunting(ctx, width, height, time, variant, festival === 'republic-day' ? 'republic' : 'independence');
    }

    if (festival === 'children-day') {
      drawBalloons(ctx, width, height, time, variant);
    }

    if (festival === 'eid-ul-fitr') {
      drawEidLanterns(ctx, width, height, time, variant);
    }

    if (festival === 'buddha-purnima') {
      const lotusSize = isPopup ? 20 : 30;
      const lotusAlpha = dark() ? 0.58 : 0.46;
      drawLotus(ctx, isPopup ? 30 : 48, height - (isPopup ? 22 : 28), lotusSize, lotusAlpha, time);
      drawLotus(ctx, width - (isPopup ? 30 : 48), height - (isPopup ? 22 : 28), lotusSize, lotusAlpha, time + 0.9);
    }

    if (festival === 'onam') {
      const pookalamRadius = isPopup ? 20 : 30;
      const pookalamAlpha = dark() ? 0.62 : 0.52;
      drawPookalam(ctx, isPopup ? 28 : 44, height - (isPopup ? 26 : 34), pookalamRadius, pookalamAlpha, time);
      drawPookalam(ctx, width - (isPopup ? 28 : 44), height - (isPopup ? 26 : 34), pookalamRadius, pookalamAlpha, time + 0.9);
    }

    if (festival === 'govardhan-puja') {
      drawGovardhanHills(ctx, width, height, time, variant);
    }

    if (festival === 'bhai-dooj') {
      const tilakSize = isPopup ? 9 : 13;
      drawDiyas(ctx, width, height, time, variant);
      drawBhaiDoojTilak(ctx, isPopup ? 30 : 44, height - (isPopup ? 46 : 54), tilakSize, dark() ? 0.5 : 0.42);
      drawBhaiDoojTilak(ctx, width - (isPopup ? 30 : 44), height - (isPopup ? 46 : 54), tilakSize, dark() ? 0.5 : 0.42);
    }

    if (festival === 'raksha-bandhan') {
      drawRakhiThread(ctx, width, height, 0, 'left', time, dark() ? 0.72 : 0.8);
      drawRakhiThread(ctx, width, height, 0, 'right', time, dark() ? 0.72 : 0.8);
    }

    if (festival === 'janmashtami') {
      const sway = Math.sin(time * 0.9) * 0.06;
      const len = clamp(Math.min(width, height) * 0.22, 68, 150);
      drawPeacockFeather(ctx, 6, 8, len, -0.55, sway, dark() ? 0.68 : 0.72);
      drawPeacockFeather(ctx, width - 6, 12, len * 0.9, 0.55, -sway, dark() ? 0.65 : 0.7);
      if (!isPopup) {
        drawPeacockFeather(ctx, 14, height - 6, len * 0.72, 2.55, sway * 0.8, dark() ? 0.4 : 0.45);
        drawPeacockFeather(ctx, width - 14, height - 8, len * 0.68, -2.5, -sway * 0.8, dark() ? 0.36 : 0.42);
      }
      // Subtle flute-inspired diagonal.
      ctx.save();
      ctx.globalAlpha = dark() ? 0.22 : 0.18;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      const fx = width - (isPopup ? 86 : 132);
      const fy = height - (isPopup ? 54 : 74);
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + 54, fy - 18);
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(fx + 14 + i * 12, fy - 4.6 - i * 4, 1.4, 0, TWO_PI);
        ctx.fill();
      }
      ctx.restore();
    }

    if (festival === 'diwali') {
      if (topScrollY < 200) {
        ctx.save();
        if (topScrollY) ctx.translate(0, -topScrollY);
        drawStringLights(ctx, width, variant, time);
        ctx.restore();
      }
      drawDiyas(ctx, width, height, time, variant);
    }

    if (festival === 'holi') {
      // Soft colour splashes hugging the viewport edges.
      const palette = PALETTES.holi;
      ctx.save();
      const splashes: Array<[number, number, number, number]> = [
        [0, 0, clamp(width * 0.2, 90, 240), 0],
        [width, height * 0.14, clamp(width * 0.16, 70, 190), 1],
        [width * 0.06, height, clamp(width * 0.18, 80, 210), 2],
        [width, height, clamp(width * 0.22, 90, 250), 3],
      ];
      for (const [sx, sy, size, idx] of splashes) {
        ctx.globalAlpha = dark() ? 0.16 : 0.13;
        const sprite = getGlowSprite(palette[idx % palette.length]);
        ctx.drawImage(sprite, sx - size, sy - size, size * 2, size * 2);
      }
      ctx.restore();
    }

    drawBursts(time);

    for (const orb of runtime.orbs) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * 1.5 + orb.phase);
      ctx.save();
      ctx.globalAlpha = clamp(orb.alpha * (0.55 + twinkle * 0.45), 0, 1);
      const sprite = getGlowSprite(orb.color);
      const r = orb.r * (2 + twinkle * 0.35);
      ctx.drawImage(sprite, orb.x - r, orb.y - r, r * 2, r * 2);
      ctx.fillStyle = '#f8fafc';
      ctx.globalAlpha *= 0.7;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, Math.max(0.7, orb.r * 0.22), 0, TWO_PI);
      ctx.fill();
      ctx.restore();
    }

    for (const f of runtime.fallers) {
      if (f.x < -f.size * 2 || f.x > width + f.size * 2 || f.y < -f.size * 2 || f.y > height + f.size * 2) continue;
      drawPetal(ctx, f, time);
    }

    for (const kite of runtime.kites) {
      drawKite(ctx, kite, time, dark());
    }
  };

  const tick = (now: number) => {
    if (disposed || document.hidden || reduced) {
      running = false;
      frameId = 0;
      return;
    }
    const dt = lastTime > 0 ? clamp((now - lastTime) / 1000, 0, 0.05) : 0.016;
    lastTime = now;
    elapsed += dt;

    updateFallers(dt, elapsed);
    if (runtime.kites.length) updateKites(dt, elapsed);
    if (runtime.orbs.length) updateOrbs(dt, elapsed);

    if (festival === 'new-year' || festival === 'diwali') {
      runtime.nextBurstAt -= dt;
      if (runtime.nextBurstAt <= 0) {
        spawnBurst();
        runtime.nextBurstAt = festival === 'diwali' ? 3.6 + runtime.rng() * 2.4 : 2.2 + runtime.rng() * 1.8;
      }
      for (const burst of runtime.bursts) burst.age += dt;
    }

    renderFrame(elapsed);
    frameId = requestAnimationFrame(tick);
  };

  const start = () => {
    if (running || disposed || reduced || document.hidden) return;
    running = true;
    lastTime = 0;
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(tick);
  };

  const stop = () => {
    running = false;
    if (frameId) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
  };

  const renderStatic = () => {
    staticFrameId = 0;
    if (disposed || !reduced || document.hidden || reducedHidden()) return;
    if ((festival === 'new-year' || festival === 'diwali') && runtime.bursts.length === 0) {
      runtime.bursts.push({
        x: width * 0.18,
        y: height * 0.16,
        radius: isPopup ? 22 : 34,
        age: 0.25,
        duration: 1.4,
        color: pick(PALETTES.gold, runtime.rng),
        accents: [pick(PALETTES.gold, runtime.rng), pick(PALETTES.newYear, runtime.rng)],
        seed: 1147,
        soft: festival === 'diwali',
      });
      if (!isPopup) {
        runtime.bursts.push({
          x: width * 0.82,
          y: height * 0.22,
          radius: 28,
          age: 0.35,
          duration: 1.5,
          color: pick(PALETTES.gold, runtime.rng),
          accents: [pick(PALETTES.newYear, runtime.rng), pick(PALETTES.gold, runtime.rng)],
          seed: 8821,
          soft: festival === 'diwali',
        });
      }
    }
    renderFrame(0);
  };

  const requestStatic = () => {
    if (disposed || !reduced || document.hidden || reducedHidden() || staticFrameId) return;
    staticFrameId = requestAnimationFrame(renderStatic);
  };

  const onResize = () => {
    resize(false);
    if (reduced) requestStatic();
    else if (running) {
      renderFrame(elapsed);
    }
  };

  const onVisibility = () => {
    if (document.hidden) {
      stop();
      if (staticFrameId) {
        cancelAnimationFrame(staticFrameId);
        staticFrameId = 0;
      }
    } else if (reduced) {
      if (reducedHidden()) ctx.clearRect(0, 0, width, height);
      else requestStatic();
    } else {
      start();
    }
  };

  const onMotion = (mediaEvent: MediaQueryListEvent) => {
    if (!event.accessibility.respectsReducedMotion) return;
    reduced = mediaEvent.matches;
    if (reduced) {
      stop();
      resize(true);
      if (reducedHidden()) ctx.clearRect(0, 0, width, height);
      else requestStatic();
    } else {
      if (staticFrameId) {
        cancelAnimationFrame(staticFrameId);
        staticFrameId = 0;
      }
      resize(true);
      start();
    }
  };

  host.dataset.aquaFestival = festival;
  resize(true);
  renderFrame(0);

  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  if (motionQuery) {
    if (typeof motionQuery.addEventListener === 'function') motionQuery.addEventListener('change', onMotion);
    else if (typeof (motionQuery as unknown as { addListener?: (cb: (e: MediaQueryListEvent) => void) => void }).addListener === 'function') {
      (motionQuery as unknown as { addListener: (cb: (e: MediaQueryListEvent) => void) => void }).addListener(onMotion);
    }
  }

  if (reduced) {
    if (reducedHidden()) ctx.clearRect(0, 0, width, height);
    else requestStatic();
  } else if (!document.hidden) {
    start();
  }

  return () => {
    if (disposed) return;
    disposed = true;
    stop();
    if (staticFrameId) {
      cancelAnimationFrame(staticFrameId);
      staticFrameId = 0;
    }
    window.removeEventListener('resize', onResize);
    window.removeEventListener('orientationchange', onResize);
    for (const t of respawnTimers) window.clearTimeout(t);
    respawnTimers.length = 0;
    for (const cleanup of surfaceCleanupListeners) cleanup();
    surfaceCleanupListeners.length = 0;
    for (const node of surfaceCharmNodes) {
      const parent = node.parentElement;
      node.remove();
      if (parent && parent.dataset.aquaCharmPos === 'static') {
        parent.style.position = '';
        delete parent.dataset.aquaCharmPos;
      }
    }
    surfaceCharmNodes.length = 0;
    document.removeEventListener('visibilitychange', onVisibility);
    if (motionQuery) {
      if (typeof motionQuery.removeEventListener === 'function') motionQuery.removeEventListener('change', onMotion);
      else if (typeof (motionQuery as unknown as { removeListener?: (cb: (e: MediaQueryListEvent) => void) => void }).removeListener === 'function') {
        (motionQuery as unknown as { removeListener: (cb: (e: MediaQueryListEvent) => void) => void }).removeListener(onMotion);
      }
    }
    delete host.dataset.aquaFestival;
  };
}
