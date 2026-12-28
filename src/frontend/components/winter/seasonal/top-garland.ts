import type { WinterVariant } from '../config';
import { clamp, TWO_PI } from '../scene-shared';
import type { FestivalId } from './types';

type TopGarlandMotif =
  | 'flowers'
  | 'kite-flowers'
  | 'holi'
  | 'rakhi'
  | 'peacock'
  | 'lotus'
  | 'leaves'
  | 'ornaments'
  | 'stars'
  | 'lanterns'
  | 'balloons';

interface TopGarlandSpec {
  motif: TopGarlandMotif;
  palette: readonly string[];
  rope: string;
  leaves?: string;
  accent?: string;
  sag?: number;
}

/**
 * Festivals whose top decoration is already drawn by a dedicated canvas
 * routine (mango/marigold garlands, jasmine/dussehra torans, tricolor bunting
 * and Diwali string lights). Every other festival uses the shared top garland
 * below so all registered festivals receive a full-width top decoration.
 */
export const BESPOKE_TOP_GARLAND: ReadonlySet<FestivalId> = new Set<FestivalId>([
  'ugadi',
  'ganesh-chaturthi',
  'rama-navami',
  'dussehra',
  'republic-day',
  'independence-day',
  'diwali',
]);

export const TOP_GARLAND_STYLES: Partial<Record<FestivalId, TopGarlandSpec>> = {
  christmas: {
    motif: 'ornaments',
    palette: ['#ef4444', '#fbbf24', '#22c55e', '#38bdf8', '#f472b6'],
    rope: 'rgba(22, 101, 52, 0.5)',
    leaves: '#15803d',
    accent: '#fef3c7',
  },
  'new-year': {
    motif: 'stars',
    palette: ['#fbbf24', '#38bdf8', '#f8fafc', '#f472b6', '#a78bfa'],
    rope: 'rgba(180, 83, 9, 0.4)',
    accent: '#fde68a',
  },
  sankranti: {
    motif: 'kite-flowers',
    palette: ['#f59e0b', '#ea580c', '#dc2626', '#16a34a', '#38bdf8'],
    rope: 'rgba(180, 83, 9, 0.38)',
    leaves: '#16a34a',
  },
  'maha-shivaratri': {
    motif: 'leaves',
    palette: ['#f8fafc', '#ddd6fe', '#c4b5fd', '#a78bfa'],
    rope: 'rgba(99, 102, 241, 0.4)',
    leaves: '#16a34a',
    accent: '#facc15',
  },
  holi: {
    motif: 'holi',
    palette: ['#ec4899', '#facc15', '#38bdf8', '#a855f7', '#fb923c', '#4ade80'],
    rope: 'rgba(190, 24, 93, 0.32)',
  },
  'raksha-bandhan': {
    motif: 'rakhi',
    palette: ['#f43f5e', '#fbbf24', '#fb7185', '#f59e0b'],
    rope: 'rgba(190, 24, 93, 0.42)',
    accent: '#fde68a',
  },
  janmashtami: {
    motif: 'peacock',
    palette: ['#0284c7', '#10b981', '#facc15', '#0ea5e9'],
    rope: 'rgba(2, 132, 199, 0.4)',
    leaves: '#22c55e',
    accent: '#fbbf24',
  },
  navaratri: {
    motif: 'flowers',
    palette: ['#e11d48', '#fb923c', '#f59e0b', '#facc15'],
    rope: 'rgba(146, 64, 14, 0.4)',
    leaves: '#16a34a',
  },
  'eid-ul-fitr': {
    motif: 'lanterns',
    palette: ['#14b8a6', '#facc15', '#fde68a', '#2dd4bf'],
    rope: 'rgba(180, 83, 9, 0.38)',
    accent: '#fde68a',
  },
  'buddha-purnima': {
    motif: 'lotus',
    palette: ['#f0abfc', '#fbcfe8', '#e879f9', '#fef3c7'],
    rope: 'rgba(168, 85, 247, 0.38)',
    leaves: '#86efac',
    accent: '#fbbf24',
  },
  onam: {
    motif: 'flowers',
    palette: ['#fb923c', '#facc15', '#f97316', '#ef4444'],
    rope: 'rgba(180, 83, 9, 0.38)',
    leaves: '#16a34a',
  },
  'govardhan-puja': {
    motif: 'leaves',
    palette: ['#facc15', '#fde68a', '#fb923c', '#a3e635'],
    rope: 'rgba(22, 101, 52, 0.4)',
    leaves: '#16a34a',
    accent: '#fef3c7',
  },
  'bhai-dooj': {
    motif: 'flowers',
    palette: ['#e11d48', '#fb7185', '#f59e0b', '#facc15'],
    rope: 'rgba(146, 64, 14, 0.4)',
    leaves: '#16a34a',
  },
  'children-day': {
    motif: 'balloons',
    palette: ['#f472b6', '#38bdf8', '#facc15', '#4ade80', '#a78bfa'],
    rope: 'rgba(100, 116, 139, 0.4)',
  },
};

function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outer: number,
  inner: number,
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
  for (let i = 0; i < 8; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (i / 8) * TWO_PI - Math.PI / 2;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  length: number,
  color: string,
  alpha = 0.78,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, length, length * 0.38, 0, 0, TWO_PI);
  ctx.fill();
  ctx.restore();
}

function drawFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  center: string,
  petals = 5,
  rotation = 0,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha *= 0.92;
  ctx.fillStyle = color;
  for (let p = 0; p < petals; p += 1) {
    const angle = (p / petals) * TWO_PI;
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(angle) * radius * 0.58,
      Math.sin(angle) * radius * 0.58,
      radius * 0.52,
      radius * 0.36,
      angle,
      0,
      TWO_PI,
    );
    ctx.fill();
  }
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.32, 0, TWO_PI);
  ctx.fill();
  ctx.restore();
}

function drawOrnament(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  cap: string,
) {
  ctx.save();
  ctx.globalAlpha *= 0.94;
  ctx.fillStyle = cap;
  ctx.fillRect(x - radius * 0.28, y - radius * 1.34, radius * 0.56, radius * 0.42);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(x - radius * 0.32, y - radius * 0.34, radius * 0.2, radius * 0.32, -0.5, 0, TWO_PI);
  ctx.fill();
  ctx.restore();
}

function drawLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  accent: string,
) {
  ctx.save();
  ctx.globalAlpha *= 0.9;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x, y - 7);
  ctx.lineTo(x, y - 3.6);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.fillRect(x - 2.6, y - 3.8, 5.2, 1.4);
  ctx.fillRect(x - 2.2, y + 3.4, 4.4, 1.2);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, 3.6, 4.6, 0, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.beginPath();
  ctx.ellipse(x - 1, y - 1.2, 1, 1.8, -0.3, 0, TWO_PI);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(x, y + 4.6);
  ctx.lineTo(x, y + 7.4);
  ctx.stroke();
  ctx.restore();
}

function drawKite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  sway: number,
) {
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.globalAlpha *= 0.9;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -5.4);
  ctx.lineTo(4.4, 0);
  ctx.lineTo(0, 6.4);
  ctx.lineTo(-4.4, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(0, -5.4);
  ctx.lineTo(0, 6.4);
  ctx.moveTo(-4.4, 0);
  ctx.lineTo(4.4, 0);
  ctx.stroke();
  ctx.restore();
}

function drawRakhi(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, accent: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= 0.94;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-5.5, -1.4);
  ctx.quadraticCurveTo(0, 1.4, 5.5, -1.4);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(0, 1.8, 4.8, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 1.8, 3.5, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(0, 1.8, 1.4, 0, TWO_PI);
  ctx.fill();
  ctx.restore();
}

function drawBalloon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  sway: number,
) {
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.globalAlpha *= 0.9;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(0, 5.4);
  ctx.quadraticCurveTo(2.4, 9.5, -0.6, 13);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, 4.2, 5.4, 0, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-1.2, -1.6, 1.1, 1.6, -0.35, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-1.4, 5.2);
  ctx.lineTo(1.4, 5.2);
  ctx.lineTo(0, 6.7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLotus(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  center: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= 0.92;
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i += 1) {
    const angle = -Math.PI * 0.9 + (i / 4) * Math.PI * 0.8;
    ctx.save();
    ctx.rotate(angle + Math.PI / 2);
    ctx.beginPath();
    ctx.ellipse(0, -radius * 0.45, radius * 0.3, radius * 0.66, 0, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(0, -radius * 0.12, radius * 0.3, 0, TWO_PI);
  ctx.fill();
  ctx.restore();
}

function drawSwagItem(
  ctx: CanvasRenderingContext2D,
  spec: TopGarlandSpec,
  motif: TopGarlandMotif,
  x: number,
  y: number,
  index: number,
  time: number,
  variant: WinterVariant,
) {
  const compact = variant === 'popup';
  const palette = spec.palette;
  const color = palette[index % palette.length];
  const accent = spec.accent ?? '#fef3c7';
  const sway = Math.sin(time * 1.05 + x * 0.04) * (compact ? 0.45 : 0.65);

  switch (motif) {
    case 'ornaments': {
      if (index % 4 === 0 && spec.leaves) {
        drawLeaf(ctx, x, y + 3, 1.05, 4.4, spec.leaves);
        drawLeaf(ctx, x + 4, y + 3, -0.9, 4, spec.leaves);
      }
      if (index % 2 === 0) {
        drawOrnament(ctx, x + sway, y + 6, compact ? 3.2 : 4.3, color, '#fbbf24');
      } else {
        drawStar(ctx, x + sway, y + 4, compact ? 2.4 : 3.2, 1, accent, 0.9, time * 0.25 + index);
      }
      break;
    }
    case 'stars': {
      if (index % 3 === 0) {
        ctx.save();
        ctx.globalAlpha *= 0.72;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x - 4, y);
        ctx.lineTo(x + 4, y);
        ctx.lineTo(x + sway, y + 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        drawStar(
          ctx,
          x + sway,
          y + 4.5,
          (compact ? 2.8 : 4) * (index % 4 === 1 ? 1 : 0.8),
          compact ? 1.1 : 1.5,
          color,
          0.92,
          time * 0.2 + index * 0.7,
        );
      }
      break;
    }
    case 'kite-flowers': {
      if (index % 3 === 1) {
        drawKite(ctx, x - 1, y + 6, color, sway);
      } else if (index % 2 === 0) {
        drawFlower(ctx, x + sway, y + 4.6, compact ? 3.2 : 4.4, color, accent, 6, index * 0.4);
      } else if (spec.leaves) {
        drawLeaf(ctx, x + sway, y + 3.2, index % 4 === 0 ? 0.7 : -0.7, compact ? 3.6 : 4.8, spec.leaves);
      }
      break;
    }
    case 'holi': {
      ctx.save();
      ctx.globalAlpha *= 0.88;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + sway, y + 4.2, compact ? 3.4 : 4.5, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.beginPath();
      ctx.arc(x + sway - 1, y + 3.1, compact ? 1 : 1.3, 0, TWO_PI);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'rakhi': {
      if (index % 2 === 0) {
        drawRakhi(ctx, x + sway, y + 1.6, color, accent);
      } else {
        drawFlower(ctx, x + sway, y + 4.5, compact ? 3.2 : 4.3, color, accent, 5, index * 0.3);
      }
      break;
    }
    case 'peacock': {
      if (index % 2 === 0) {
        ctx.save();
        ctx.translate(x + sway, y + 5.2);
        ctx.globalAlpha *= 0.92;
        ctx.fillStyle = '#0f766e';
        ctx.beginPath();
        ctx.ellipse(0, 0, compact ? 4.4 : 5.8, compact ? 5.2 : 6.8, 0, 0, TWO_PI);
        ctx.fill();
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.ellipse(0, 0, compact ? 2.5 : 3.3, compact ? 3.2 : 4.2, 0, 0, TWO_PI);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(0, 0, compact ? 1.2 : 1.6, 0, TWO_PI);
        ctx.fill();
        ctx.restore();
        if (spec.leaves) drawLeaf(ctx, x + sway, y + 9, 0.4, 3.4, spec.leaves);
      } else {
        drawFlower(ctx, x + sway, y + 4.5, compact ? 3.1 : 4.2, '#facc15', '#f97316', 5, index);
      }
      break;
    }
    case 'lotus': {
      if (index % 3 === 0 && spec.leaves) {
        drawLeaf(ctx, x + sway, y + 4, 0.55, 4.2, spec.leaves);
        drawLeaf(ctx, x + 3 + sway, y + 4, -0.6, 3.8, spec.leaves);
      } else {
        drawLotus(ctx, x + sway, y + 6.5, compact ? 4.4 : 5.8, color, accent);
      }
      break;
    }
    case 'leaves': {
      if (index % 3 === 0 && spec.leaves) {
        drawLeaf(ctx, x + sway, y + 4, 0.75, compact ? 4.2 : 5.5, spec.leaves, 0.85);
        drawLeaf(ctx, x + 3 + sway, y + 4, -0.7, compact ? 3.8 : 5, spec.leaves, 0.8);
      }
      if (index % 2 === 0) {
        drawFlower(ctx, x + sway, y + 5, compact ? 3.1 : 4.2, color, accent, 5, index * 0.37);
      } else if (index % 3 !== 0) {
        drawLeaf(ctx, x + sway, y + 4.2, index % 4 === 1 ? 0.85 : -0.85, compact ? 4 : 5.2, spec.leaves ?? '#16a34a');
      }
      break;
    }
    case 'lanterns': {
      if (index % 3 === 0) {
        drawStar(ctx, x + sway, y + 2.5, compact ? 2.3 : 3.1, 0.9, accent, 0.9, index);
      } else if (index % 3 === 1) {
        drawLantern(ctx, x + sway, y + 8, color, accent);
      } else {
        ctx.save();
        ctx.translate(x + sway, y + 3);
        ctx.scale(compact ? 0.7 : 0.9, compact ? 0.7 : 0.9);
        ctx.globalAlpha *= 0.88;
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(0, 0, 5.4, 0.35, Math.PI * 1.65);
        ctx.arc(2.2, 0, 3.6, Math.PI * 1.65, 0.35, true);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'balloons': {
      if (index % 2 === 0) {
        drawBalloon(ctx, x, y + 10, color, sway);
      } else {
        ctx.save();
        ctx.globalAlpha *= 0.82;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x - (compact ? 3.4 : 4.6), y);
        ctx.lineTo(x + (compact ? 3.4 : 4.6), y);
        ctx.lineTo(x + sway, y + (compact ? 7 : 9));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'flowers':
    default: {
      if (index % 4 === 0 && spec.leaves) {
        drawLeaf(ctx, x + sway, y + 3.4, 0.8, compact ? 3.8 : 5, spec.leaves);
        drawLeaf(ctx, x + 3 + sway, y + 3.4, -0.8, compact ? 3.4 : 4.5, spec.leaves);
      }
      drawFlower(
        ctx,
        x + sway,
        y + 4.8,
        compact ? 3.1 : 4.3,
        color,
        index % 3 === 0 ? accent : '#fef3c7',
        index % 2 === 0 ? 5 : 6,
        index * 0.35,
      );
      break;
    }
  }
}

/**
 * Draws a compact full-width festive swag along the top edge for festivals
 * that do not have a dedicated toran/bunting routine. Shared by the festival,
 * winter-snow and New Year canvases so every registered festival displays the
 * same top-edge decoration treatment across the dashboard and popup.
 */
export function drawFestivalTopGarland(
  ctx: CanvasRenderingContext2D,
  festival: FestivalId,
  width: number,
  height: number,
  time: number,
  variant: WinterVariant,
): boolean {
  const spec = TOP_GARLAND_STYLES[festival];
  if (!spec || width <= 0 || height <= 0) return false;
  const compact = variant === 'popup';
  const swags = compact ? 2 : Math.max(2, Math.min(5, Math.round(width / 320)));
  const span = width / swags;
  const sag = compact ? 11 : (spec.sag ?? clamp(height * 0.032, 13, 26));
  const step = compact ? 17 : 22;
  const motif = spec.motif;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let s = 0; s < swags; s += 1) {
    const x0 = s * span;
    const x1 = Math.min(width, (s + 1) * span);
    ctx.strokeStyle = spec.rope;
    ctx.lineWidth = compact ? 0.9 : 1.1;
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 4) {
      const t = (x - x0) / Math.max(1, x1 - x0);
      const y = Math.sin(Math.PI * t) * sag + 2 + Math.sin(time * 0.9 + x * 0.035) * 0.4;
      if (x === x0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    let index = 0;
    for (let x = x0 + step * 0.55; x < x1 - step * 0.3; x += step) {
      const t = (x - x0) / Math.max(1, x1 - x0);
      const y = Math.sin(Math.PI * t) * sag + 2 + Math.sin(time * 0.9 + x * 0.035) * 0.4;
      ctx.save();
      drawSwagItem(ctx, spec, motif, x, y, index + s, time, variant);
      ctx.restore();
      index += 1;
    }
  }
  ctx.restore();
  return true;
}
