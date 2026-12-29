import qrcode from 'qrcode-generator';
import { formatDays, formatNextGoal } from '../../shared/share-messages';

export interface SocialImageSnapshot {
  login: string;
  avatarUrl?: string;
  solved: number;
  currentStreak: number;
  longestStreak: number;
  qrUrl: string;
  snapshotDate: string;
  isoDate?: string;
}

export interface GeneratedSocialImage {
  blob: Blob;
  file: File;
  filename: string;
  dataUrl: string;
  width: number;
  height: number;
}

const EXPORT_TEMPLATE_VERSION = 'v5';
let cachedKey = '';
let cachedResult: GeneratedSocialImage | null = null;

export function buildSocialImageFilename(login: string, isoDate?: string): string {
  const safeLogin = (login || 'aqua-coder').toLowerCase().replace(/[^a-z0-9-_]+/g, '-').replace(/^-+|-+$/g, '') || 'aqua-coder';
  const safeDate = (isoDate || new Date().toISOString().slice(0, 10)).replace(/[^0-9-]/g, '');
  return `aqua-coding-journey-${safeLogin}-${safeDate}.png`;
}

function loadImage(src?: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 4000);
    img.onload = () => { window.clearTimeout(timer); resolve(img); };
    img.onerror = () => { window.clearTimeout(timer); resolve(null); };
    img.src = src;
  });
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawLaurel(ctx: CanvasRenderingContext2D, cx: number, cy: number, side: -1 | 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(side, 1);
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.78)';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, 138, Math.PI * 0.68, Math.PI * 1.32);
  ctx.stroke();

  const angles = [0.75, 0.86, 0.97, 1.08, 1.19, 1.29];
  for (const a of angles) {
    const rad = Math.PI * a;
    const lx = Math.cos(rad) * 138;
    const ly = Math.sin(rad) * 138;
    // Outer pointed leaf
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rad - Math.PI * 0.56);
    const leafGrad = ctx.createLinearGradient(0, 0, -28, 0);
    leafGrad.addColorStop(0, '#0ea5e9');
    leafGrad.addColorStop(1, '#a5f3fc');
    ctx.fillStyle = leafGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-12, -10, -29, -2);
    ctx.quadraticCurveTo(-13, 8, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Inner pointed leaf
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rad + Math.PI * 0.42);
    const innerGrad = ctx.createLinearGradient(0, 0, -22, 0);
    innerGrad.addColorStop(0, '#0284c7');
    innerGrad.addColorStop(1, '#67e8f9');
    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-10, -8, -23, -1);
    ctx.quadraticCurveTo(-10, 6, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawFlame(ctx: CanvasRenderingContext2D, cx: number, cy: number, active: boolean) {
  ctx.save();
  ctx.translate(cx - 22, cy - 26);
  ctx.scale(1.22, 1.22);
  const outer = ctx.createLinearGradient(18, 2, 18, 40);
  outer.addColorStop(0, active ? '#fde047' : '#cbd5e1');
  outer.addColorStop(0.5, active ? '#fb923c' : '#94a3b8');
  outer.addColorStop(1, active ? '#dc2626' : '#475569');
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.moveTo(18.6, 2.5);
  ctx.bezierCurveTo(19.2, 7.9, 16.8, 11.4, 14.1, 13.9);
  ctx.bezierCurveTo(13.7, 11.8, 12.8, 10, 11.3, 8.6);
  ctx.bezierCurveTo(7.2, 13, 4.5, 18.4, 4.5, 24.4);
  ctx.bezierCurveTo(4.5, 32.6, 10.6, 39, 18, 39);
  ctx.bezierCurveTo(25.4, 39, 31.5, 32.6, 31.5, 24.4);
  ctx.bezierCurveTo(31.5, 17.2, 26.8, 10.2, 18.6, 2.5);
  ctx.closePath();
  ctx.fill();

  const inner = ctx.createLinearGradient(18, 15, 18, 36);
  inner.addColorStop(0, active ? '#fef9c3' : '#e2e8f0');
  inner.addColorStop(1, active ? '#f97316' : '#64748b');
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.ellipse(18, 27.5, 6.2, 8.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCodeCheck(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.translate(cx - 20, cy - 20);
  ctx.scale(1.65, 1.65);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(7, 8); ctx.lineTo(3, 12); ctx.lineTo(7, 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(17, 8); ctx.lineTo(21, 12); ctx.lineTo(17, 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(9.5, 12.5); ctx.lineTo(11.3, 14.3); ctx.lineTo(15, 10.2); ctx.stroke();
  ctx.restore();
}

function drawTrophy(ctx: CanvasRenderingContext2D, cx: number, cy: number, color = '#facc15', scale = 1.6) {
  ctx.save();
  ctx.translate(cx - 12 * scale, cy - 12 * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(6, 3); ctx.lineTo(18, 3); ctx.lineTo(18, 9);
  ctx.arc(12, 9, 6, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(10.5, 15, 3, 4);
  ctx.fillRect(7, 19, 10, 2.2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.9;
  ctx.beginPath(); ctx.arc(5.5, 7.5, 2.6, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(18.5, 7.5, 2.6, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
  ctx.restore();
}

function drawTarget(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.strokeStyle = '#c4b5fd';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#a78bfa';
  ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ede9fe';
  ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.stroke();
  // Diagonal golden arrow from upper-right to center
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx + 15, cy - 15); ctx.lineTo(cx, cy); ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.beginPath(); ctx.moveTo(cx + 15, cy - 15); ctx.lineTo(cx + 15, cy - 8); ctx.lineTo(cx + 8, cy - 15); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath(); ctx.arc(cx, cy, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawShieldCheck(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.translate(cx - 10, cy - 10);
  ctx.scale(0.84, 0.84);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(12, 2); ctx.lineTo(20, 5); ctx.lineTo(20, 12);
  ctx.quadraticCurveTo(20, 18, 12, 22);
  ctx.quadraticCurveTo(4, 18, 4, 12);
  ctx.lineTo(4, 5); ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8.5, 12); ctx.lineTo(11, 14.5); ctx.lineTo(15.5, 9.5); ctx.stroke();
  ctx.restore();
}

function drawBan(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 6.3, cy - 6.3); ctx.lineTo(cx + 6.3, cy + 6.3); ctx.stroke();
  ctx.restore();
}

function drawEyeOff(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.translate(cx - 10, cy - 10);
  ctx.scale(0.84, 0.84);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(3, 12); ctx.quadraticCurveTo(12, 4, 21, 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(3, 12); ctx.quadraticCurveTo(12, 20, 21, 12); ctx.stroke();
  ctx.beginPath(); ctx.arc(12, 12, 3, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, 4); ctx.lineTo(20, 20); ctx.stroke();
  ctx.restore();
}

function drawGitHubMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color = '#f8fafc') {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#06243a';
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.14, r * 0.52, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx - r * 0.42, cy - r * 0.18); ctx.lineTo(cx - r * 0.25, cy - r * 0.62); ctx.lineTo(cx - r * 0.05, cy - r * 0.24); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx + r * 0.42, cy - r * 0.18); ctx.lineTo(cx + r * 0.25, cy - r * 0.62); ctx.lineTo(cx + r * 0.05, cy - r * 0.24); ctx.fill();
  ctx.fillRect(cx - r * 0.18, cy + r * 0.42, r * 0.36, r * 0.6);
  ctx.restore();
}

function drawChromeLogo(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 6, Math.PI / 2); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fillStyle = '#facc15'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI / 2, Math.PI * 7 / 6); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fillStyle = '#22c55e'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 7 / 6, Math.PI * 11 / 6); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fillStyle = '#ef4444'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.48, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.38, 0, Math.PI * 2); ctx.fillStyle = '#2563eb'; ctx.fill();
  ctx.restore();
}

export async function renderAquaSocialImage(snapshot: SocialImageSnapshot): Promise<GeneratedSocialImage> {
  const key = JSON.stringify({
    v: EXPORT_TEMPLATE_VERSION,
    l: snapshot.login,
    a: snapshot.avatarUrl ?? '',
    s: snapshot.solved,
    c: snapshot.currentStreak,
    b: snapshot.longestStreak,
    q: snapshot.qrUrl,
    d: snapshot.snapshotDate,
  });
  if (cachedKey === key && cachedResult) return cachedResult;

  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const [logoImg, iconImg, avatarImg] = await Promise.all([
    loadImage('images/brand/aqua-logo.png'),
    loadImage('assets/icons/icon128.png'),
    loadImage(snapshot.avatarUrl),
  ]);

  // Opaque deep ocean background
  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#041f38');
  bg.addColorStop(0.5, '#031122');
  bg.addColorStop(1, '#062c4d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  const glowTop = ctx.createRadialGradient(540, 110, 40, 540, 110, 520);
  glowTop.addColorStop(0, 'rgba(14, 165, 233, 0.32)');
  glowTop.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = glowTop;
  ctx.fillRect(0, 0, size, size);

  const glowBottom = ctx.createRadialGradient(540, 1020, 60, 540, 1020, 560);
  glowBottom.addColorStop(0, 'rgba(34, 211, 238, 0.30)');
  glowBottom.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = glowBottom;
  ctx.fillRect(0, 0, size, size);

  // Underwater light rays from upper center
  const rays: Array<[number, number, number]> = [
    [220, 420, 0.08], [380, 560, 0.11], [540, 740, 0.13], [700, 900, 0.09], [860, 1020, 0.06],
  ];
  for (const [topX, botX, alpha] of rays) {
    ctx.save();
    const rg = ctx.createLinearGradient(topX, 0, botX, 620);
    rg.addColorStop(0, `rgba(103, 232, 249, ${alpha})`);
    rg.addColorStop(1, 'rgba(103, 232, 249, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(topX - 24, 0);
    ctx.lineTo(topX + 24, 0);
    ctx.lineTo(botX + 110, 660);
    ctx.lineTo(botX - 110, 660);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 3-layer flowing gradient waves with luminous crest highlights
  const waveLayers = [
    { y: 925, cp1y: 845, cp2y: 995, endY: 890, top: 'rgba(14, 165, 233, 0.32)', bot: 'rgba(4, 28, 52, 0.08)', crest: 'rgba(125, 211, 252, 0.38)' },
    { y: 965, cp1y: 910, cp2y: 1030, endY: 940, top: 'rgba(34, 211, 238, 0.30)', bot: 'rgba(4, 28, 52, 0.12)', crest: 'rgba(165, 243, 252, 0.50)' },
    { y: 1005, cp1y: 965, cp2y: 1045, endY: 985, top: 'rgba(56, 189, 248, 0.34)', bot: 'rgba(3, 18, 36, 0.25)', crest: 'rgba(224, 242, 254, 0.58)' },
  ];
  for (const w of waveLayers) {
    ctx.save();
    const wg = ctx.createLinearGradient(0, w.y - 60, 0, 1080);
    wg.addColorStop(0, w.top);
    wg.addColorStop(1, w.bot);
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(0, w.y);
    ctx.bezierCurveTo(260, w.cp1y, 520, w.cp2y, 780, w.endY + 25);
    ctx.bezierCurveTo(940, w.endY - 10, 1020, w.endY + 10, 1080, w.endY);
    ctx.lineTo(1080, 1080); ctx.lineTo(0, 1080); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = w.crest;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, w.y);
    ctx.bezierCurveTo(260, w.cp1y, 520, w.cp2y, 780, w.endY + 25);
    ctx.bezierCurveTo(940, w.endY - 10, 1020, w.endY + 10, 1080, w.endY);
    ctx.stroke();
    ctx.restore();
  }

  // Droplets
  const droplets: Array<[number, number, number]> = [
    [88, 170, 9], [992, 190, 7], [66, 680, 8], [1018, 740, 10], [998, 835, 6], [122, 860, 6],
  ];
  for (const [dx, dy, dr] of droplets) {
    ctx.beginPath(); ctx.arc(dx, dy, dr, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.25)'; ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  }

  // Header
  if (logoImg) {
    const logoH = 72;
    const logoW = (logoImg.width / Math.max(1, logoImg.height)) * logoH;
    ctx.drawImage(logoImg, (size - logoW) / 2, 42, logoW, logoH);
  } else {
    ctx.fillStyle = '#22d3ee'; ctx.font = 'italic 900 58px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('Aqua', size / 2, 98);
  }
  ctx.fillStyle = '#cbd5e1'; ctx.font = '500 22px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('—  Coding Journey  —', size / 2, 144);

  // Main heading
  ctx.font = 'italic 900 62px system-ui, sans-serif';
  const myW = ctx.measureText('My Coding ').width;
  const prW = ctx.measureText('Progress').width;
  const hs = (size - (myW + prW)) / 2;
  ctx.textAlign = 'left'; ctx.fillStyle = '#f8fafc'; ctx.fillText('My Coding ', hs, 224);
  const pg = ctx.createLinearGradient(hs + myW, 0, hs + myW + prW, 0);
  pg.addColorStop(0, '#67e8f9'); pg.addColorStop(1, '#0ea5e9');
  ctx.fillStyle = pg; ctx.fillText('Progress', hs + myW, 224);

  ctx.textAlign = 'center'; ctx.fillStyle = '#cbd5e1'; ctx.font = 'italic 500 24px system-ui, sans-serif';
  ctx.fillText('Building consistency, one problem at a time!', size / 2, 266);

  // Avatar + Laurels + GitHub badge
  const avCx = 230, avCy = 428, avR = 104;
  drawLaurel(ctx, avCx, avCy, -1);
  drawLaurel(ctx, avCx, avCy, 1);

  const ringGrad = ctx.createLinearGradient(avCx - avR, avCy - avR, avCx + avR, avCy + avR);
  ringGrad.addColorStop(0, '#67e8f9'); ringGrad.addColorStop(0.5, '#0284c7'); ringGrad.addColorStop(1, '#22d3ee');
  ctx.save();
  ctx.shadowColor = 'rgba(34, 211, 238, 0.6)'; ctx.shadowBlur = 26;
  ctx.beginPath(); ctx.arc(avCx, avCy, avR + 8, 0, Math.PI * 2); ctx.fillStyle = ringGrad; ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(avCx, avCy, avR + 2, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.beginPath(); ctx.arc(avCx, avCy, avR, 0, Math.PI * 2); ctx.clip();
  if (avatarImg) ctx.drawImage(avatarImg, avCx - avR, avCy - avR, avR * 2, avR * 2);
  else {
    ctx.fillStyle = '#0f2942'; ctx.fillRect(avCx - avR, avCy - avR, avR * 2, avR * 2);
    ctx.fillStyle = '#e0f2fe'; ctx.font = '800 68px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText((snapshot.login || 'AQ').slice(0, 2).toUpperCase(), avCx, avCy + 24);
  }
  ctx.restore();

  // GitHub badge on avatar lower-right
  ctx.beginPath(); ctx.arc(avCx + 76, avCy + 76, 26, 0, Math.PI * 2);
  ctx.fillStyle = '#061b30'; ctx.fill();
  ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.stroke();
  drawGitHubMark(ctx, avCx + 76, avCy + 76, 16, '#f8fafc');

  // @username pill (centered, no redundant GitHub icon)
  const pillText = `@${snapshot.login}`;
  ctx.font = '700 24px system-ui, sans-serif';
  const namePillW = Math.min(350, Math.max(220, ctx.measureText(pillText).width + 52));
  const namePillX = avCx - namePillW / 2, namePillY = 568;
  rr(ctx, namePillX, namePillY, namePillW, 54, 27);
  ctx.fillStyle = 'rgba(8, 47, 73, 0.72)'; ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center';
  ctx.fillText(pillText, avCx, namePillY + 35, namePillW - 28);

  // Right column — Streak pill (rich amber gradient + golden glow)
  const rx = 430, rw = 576, active = snapshot.currentStreak > 0;
  ctx.save();
  if (active) { ctx.shadowColor = 'rgba(251, 191, 36, 0.52)'; ctx.shadowBlur = 22; }
  rr(ctx, rx, 322, rw, 84, 42);
  const sg = ctx.createLinearGradient(rx, 322, rx + rw, 406);
  if (active) {
    sg.addColorStop(0, 'rgba(120, 53, 15, 0.82)');
    sg.addColorStop(0.5, 'rgba(180, 83, 9, 0.62)');
    sg.addColorStop(1, 'rgba(120, 53, 15, 0.78)');
  } else {
    sg.addColorStop(0, 'rgba(30, 41, 59, 0.72)');
    sg.addColorStop(1, 'rgba(15, 23, 42, 0.72)');
  }
  ctx.fillStyle = sg; ctx.fill();
  ctx.restore();
  rr(ctx, rx, 322, rw, 84, 42);
  ctx.strokeStyle = active ? '#fbbf24' : 'rgba(148, 163, 184, 0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
  drawFlame(ctx, rx + 128, 364, active);
  ctx.fillStyle = active ? '#fde047' : '#cbd5e1';
  ctx.font = '800 38px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`${snapshot.currentStreak}-Day Streak`, rx + 168, 377);

  // Stat tiles (rich glass gradients + glows)
  const tileGap = 18, tileW = (rw - tileGap) / 2, tileY = 428, tileH = 122;
  ctx.save();
  ctx.shadowColor = 'rgba(56, 189, 248, 0.36)'; ctx.shadowBlur = 18;
  rr(ctx, rx, tileY, tileW, tileH, 22);
  const ctg = ctx.createLinearGradient(rx, tileY, rx + tileW, tileY + tileH);
  ctg.addColorStop(0, 'rgba(8, 47, 73, 0.82)'); ctg.addColorStop(1, 'rgba(14, 116, 144, 0.42)');
  ctx.fillStyle = ctg; ctx.fill();
  ctx.restore();
  rr(ctx, rx, tileY, tileW, tileH, 22);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)'; ctx.lineWidth = 2; ctx.stroke();
  drawCodeCheck(ctx, rx + 76, tileY + 48);
  ctx.fillStyle = '#67e8f9'; ctx.font = '800 44px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(snapshot.solved.toLocaleString(), rx + 114, tileY + 62);
  ctx.fillStyle = '#cbd5e1'; ctx.font = '600 20px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Problems Solved', rx + tileW / 2, tileY + 98);

  const bx = rx + tileW + tileGap;
  ctx.save();
  ctx.shadowColor = 'rgba(251, 191, 36, 0.34)'; ctx.shadowBlur = 18;
  rr(ctx, bx, tileY, tileW, tileH, 22);
  const gtg = ctx.createLinearGradient(bx, tileY, bx + tileW, tileY + tileH);
  gtg.addColorStop(0, 'rgba(113, 63, 18, 0.62)'); gtg.addColorStop(1, 'rgba(180, 83, 9, 0.32)');
  ctx.fillStyle = gtg; ctx.fill();
  ctx.restore();
  rr(ctx, bx, tileY, tileW, tileH, 22);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)'; ctx.lineWidth = 2; ctx.stroke();
  drawTrophy(ctx, bx + 54, tileY + 48, '#facc15', 1.4);
  ctx.fillStyle = '#fde047'; ctx.font = '800 38px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(formatDays(snapshot.longestStreak), bx + 84, tileY + 60);
  ctx.fillStyle = '#cbd5e1'; ctx.font = '600 20px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Best Streak', bx + tileW / 2, tileY + 98);

  // Next goal pill (purple outer glow + lavender border)
  const goalText = formatNextGoal(snapshot.solved, snapshot.currentStreak);
  ctx.save();
  ctx.shadowColor = 'rgba(139, 92, 246, 0.48)'; ctx.shadowBlur = 18;
  rr(ctx, rx, 570, rw, 56, 28);
  const gg = ctx.createLinearGradient(rx, 570, rx + rw, 570);
  gg.addColorStop(0, 'rgba(88, 28, 135, 0.85)'); gg.addColorStop(1, 'rgba(109, 40, 217, 0.68)');
  ctx.fillStyle = gg; ctx.fill();
  ctx.restore();
  rr(ctx, rx, 570, rw, 56, 28);
  ctx.strokeStyle = 'rgba(196, 181, 253, 0.88)'; ctx.lineWidth = 2; ctx.stroke();
  drawTarget(ctx, rx + 42, 598);
  ctx.font = '700 23px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#f8fafc';
  const ngPrefix = 'Next goal: ';
  const ngPw = ctx.measureText(ngPrefix).width;
  ctx.fillText(ngPrefix, rx + 72, 606);
  ctx.fillStyle = '#fde047';
  ctx.fillText(goalText, rx + 72 + ngPw, 606, rw - 92 - ngPw);

  // Feature strip
  const fsX = 72, fsY = 666, fsW = size - 144, fsH = 82;
  rr(ctx, fsX, fsY, fsW, fsH, 41);
  ctx.fillStyle = 'rgba(8, 47, 73, 0.55)'; ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)'; ctx.lineWidth = 2; ctx.stroke();

  const colW = fsW / 3;
  ctx.font = '700 22px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#e0f2fe';
  ctx.fillText('Sync Solutions', fsX + 86, fsY + 49);
  ctx.fillText('Save to GitHub', fsX + colW + 86, fsY + 49);
  ctx.fillText('Track Progress', fsX + colW * 2 + 86, fsY + 49);
  // Vector bolt (golden)
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(fsX + 58, fsY + 26); ctx.lineTo(fsX + 44, fsY + 44); ctx.lineTo(fsX + 54, fsY + 44);
  ctx.lineTo(fsX + 50, fsY + 58); ctx.lineTo(fsX + 66, fsY + 38); ctx.lineTo(fsX + 56, fsY + 38);
  ctx.closePath(); ctx.fill();
  drawGitHubMark(ctx, fsX + colW + 54, fsY + 41, 14, '#f8fafc');
  // Vector trending-up chart
  ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(fsX + colW * 2 + 40, fsY + 51);
  ctx.lineTo(fsX + colW * 2 + 52, fsY + 39);
  ctx.lineTo(fsX + colW * 2 + 60, fsY + 46);
  ctx.lineTo(fsX + colW * 2 + 72, fsY + 32);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(fsX + colW * 2 + 64, fsY + 32);
  ctx.lineTo(fsX + colW * 2 + 72, fsY + 32);
  ctx.lineTo(fsX + colW * 2 + 72, fsY + 40);
  ctx.stroke();
  for (let i = 1; i <= 2; i++) {
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(fsX + colW * i, fsY + 20); ctx.lineTo(fsX + colW * i, fsY + fsH - 20); ctx.stroke();
  }

  // Lower left: Tagline + trust row
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f8fafc'; ctx.font = 'italic 800 40px system-ui, sans-serif';
  ctx.fillText('Solve More. Code More.', 92, 822);
  ctx.fillStyle = '#67e8f9'; ctx.fillText('Manage Less.', 92, 870);
  ctx.fillStyle = '#cbd5e1'; ctx.font = '600 20px system-ui, sans-serif'; ctx.textAlign = 'left';
  drawShieldCheck(ctx, 102, 916);
  ctx.fillText('Free', 120, 922);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
  ctx.fillRect(184, 906, 1.5, 20);
  drawBan(ctx, 214, 916);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('Ad-free', 234, 922);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
  ctx.fillRect(326, 906, 1.5, 20);
  drawEyeOff(ctx, 356, 916);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('Tracker-free', 376, 922);

  // Lower right: QR box (caption centered below)
  const qrBoxSize = 186, qrX = 766, qrY = 762;
  ctx.save();
  ctx.shadowColor = 'rgba(34, 211, 238, 0.48)'; ctx.shadowBlur = 22;
  rr(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 24);
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.restore();
  rr(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 24);
  ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4; ctx.stroke();

  const qr = qrcode(0, 'H');
  qr.addData(snapshot.qrUrl);
  qr.make();
  const count = qr.getModuleCount();
  // QR quiet zones are specified in modules. Reserve at least four modules on
  // each side, then rasterise modules as aligned squares so Canvas does not
  // soften dense payloads through fractional-cell interpolation.
  const quietModules = 4;
  const modulePixels = Math.max(1, Math.floor(qrBoxSize / (count + quietModules * 2)));
  const gridSize = modulePixels * (count + quietModules * 2);
  const gridX = Math.round(qrX + (qrBoxSize - gridSize) / 2);
  const gridY = Math.round(qrY + (qrBoxSize - gridSize) / 2);
  const innerPad = quietModules * modulePixels;
  ctx.fillStyle = '#06243a';
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.isDark(r, c)) ctx.fillRect(gridX + innerPad + c * modulePixels, gridY + innerPad + r * modulePixels, modulePixels, modulePixels);
    }
  }
  // Preserve the original centre brand mark at low density. Reduce it in
  // proportion to module size, switch to plain square modules for dense QR
  // symbols, and omit it only when the remaining damage budget is too small.
  const density = count / qrBoxSize;
  const emb = density < 0.25 ? 24 : density < 0.31 ? 14 : 0;
  if (iconImg && emb >= modulePixels * 3) {
    const ex = qrX + (qrBoxSize - emb) / 2, ey = qrY + (qrBoxSize - emb) / 2;
    rr(ctx, ex - 3, ey - 3, emb + 6, emb + 6, 8);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.drawImage(iconImg, ex, ey, emb, emb);
  }
  ctx.textAlign = 'center'; ctx.fillStyle = '#e0f2fe'; ctx.font = 'italic 600 18px system-ui, sans-serif';
  ctx.fillText('Scan to discover Aqua', qrX + qrBoxSize / 2, qrY + qrBoxSize + 28);

  // Bottom Chrome Web Store pill + date
  const bdgX = 240, bdgY = 986, bdgW = 540, bdgH = 66;
  rr(ctx, bdgX, bdgY, bdgW, bdgH, 33);
  ctx.fillStyle = 'rgba(6, 30, 56, 0.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)'; ctx.lineWidth = 2; ctx.stroke();
  drawChromeLogo(ctx, bdgX + 54, bdgY + 33, 21);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f8fafc'; ctx.font = '700 23px system-ui, sans-serif';
  ctx.fillText('Get Aqua by TechBoy', bdgX + 94, bdgY + 30);
  ctx.fillStyle = '#bae6fd'; ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillText('Available on Chrome Web Store', bdgX + 94, bdgY + 52);

  // Snapshot date with outlined calendar vector
  ctx.textAlign = 'right'; ctx.fillStyle = '#cbd5e1'; ctx.font = '500 19px system-ui, sans-serif';
  const dateText = snapshot.snapshotDate;
  const dateW = ctx.measureText(dateText).width;
  const calX = size - 48 - dateW - 28;
  const calY = 1010;
  ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 1.8;
  rr(ctx, calX, calY, 18, 17, 3); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(calX, calY + 5); ctx.lineTo(calX + 18, calY + 5);
  ctx.moveTo(calX + 5, calY - 2); ctx.lineTo(calX + 5, calY + 2);
  ctx.moveTo(calX + 13, calY - 2); ctx.lineTo(calX + 13, calY + 2);
  ctx.stroke();
  ctx.fillText(dateText, size - 48, 1026);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(result => (result ? resolve(result) : reject(new Error('PNG export failed'))), 'image/png');
  });
  const filename = buildSocialImageFilename(snapshot.login, snapshot.isoDate);
  const file = new File([blob], filename, { type: 'image/png' });
  const dataUrl = canvas.toDataURL('image/png');

  cachedKey = key;
  cachedResult = { blob, file, filename, dataUrl, width: size, height: size };
  return cachedResult;
}
