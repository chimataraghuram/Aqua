import type { WinterVariant } from '../config';
import { getNewYearTargetYear } from './engine';
import type { FestivalId, SeasonalEvent } from './types';

export interface FestivalGarland {
  left: readonly string[];
  right: readonly string[];
  particles: readonly string[];
  accent: string;
  secondary: string;
}

export const FESTIVAL_GARLAND: Record<FestivalId, FestivalGarland> = {
  'republic-day': { left: ['🟧', '⚪', '🟩', '✨'], right: ['🇮🇳', '🟧', '🟩', '✨'], particles: ['🟧', '⚪', '🟩', '✨'], accent: '#38bdf8', secondary: '#f59e0b' },
  'independence-day': { left: ['🪁', '🟧', '⚪', '🟩'], right: ['🎆', '🟧', '🟩', '✨'], particles: ['🪁', '🟧', '⚪', '🟩'], accent: '#16a34a', secondary: '#f97316' },
  'children-day': { left: ['🧒', '🎈', '🧸', '✨'], right: ['🎨', '🎈', '🧒', '✨'], particles: ['🎈', '🧸', '🎨', '✨'], accent: '#38bdf8', secondary: '#f472b6' },
  'eid-ul-fitr': { left: ['🌙', '🏮', '✨', '🌟'], right: ['🏮', '🌙', '✨', '⭐'], particles: ['🌙', '🏮', '✨', '⭐'], accent: '#14b8a6', secondary: '#facc15' },
  'buddha-purnima': { left: ['🪷', '✨', '🌸', '💜'], right: ['🌸', '🪷', '✨', '💫'], particles: ['🪷', '🌸', '✨', '💫'], accent: '#a855f7', secondary: '#f0abfc' },
  onam: { left: ['🚣', '🌼', '🌿', '✨'], right: ['🌸', '🚣', '🌼', '🌿'], particles: ['🌼', '🌿', '🚣', '✨'], accent: '#22c55e', secondary: '#facc15' },
  'govardhan-puja': { left: ['🏔️', '🌿', '🌼', '✨'], right: ['🌱', '🏔️', '🌿', '✨'], particles: ['🌿', '🌼', '🌱', '✨'], accent: '#22c55e', secondary: '#84cc16' },
  'bhai-dooj': { left: ['🪔', '🍽️', '🌸', '✨'], right: ['🪔', '🌺', '🍬', '✨'], particles: ['🪔', '🌸', '🍬', '✨'], accent: '#f43f5e', secondary: '#f59e0b' },
  christmas: {
    left: ['🎄', '🔔', '🎁', '❄️'],
    right: ['❄️', '🎀', '🔔', '🎄'],
    particles: ['✨', '❄️', '🎄', '🔔', '🎁'],
    accent: '#dc2626',
    secondary: '#15803d',
  },
  'new-year': {
    left: ['🎆', '✨', '🎊', '🥂'],
    right: ['🎉', '2027', '✨', '🎆'],
    particles: ['🎉', '✨', '🎊', '🎆'],
    accent: '#0ea5e9',
    secondary: '#fbbf24',
  },
  sankranti: {
    left: ['🪁', '☀️', '🌾', '🍯'],
    right: ['🌾', '✨', '🪁', '🌻'],
    particles: ['🪁', '✨', '🌾', '☀️', '🌻'],
    accent: '#f59e0b',
    secondary: '#ea580c',
  },
  'maha-shivaratri': {
    left: ['🔱', '🌙', '🔔', '✨'],
    right: ['✨', '🕉️', '🪔', '🌙'],
    particles: ['✨', '🌙', '💜', '💫', '🌌'],
    accent: '#6366f1',
    secondary: '#38bdf8',
  },
  holi: {
    left: ['🌈', '🩷', '💛', '🎨'],
    right: ['🩵', '💜', '🧡', '✨'],
    particles: ['🩷', '💛', '🩵', '💜', '🧡', '✨'],
    accent: '#ec4899',
    secondary: '#8b5cf6',
  },
  ugadi: {
    left: ['🌿', '🥭', '🌼', '✨'],
    right: ['🌸', '🌿', '🌼', '🌺'],
    particles: ['🌿', '🌼', '✨', '🌸', '🥭'],
    accent: '#16a34a',
    secondary: '#facc15',
  },
  'rama-navami': {
    left: ['🪔', '🌸', '🏹', '✨'],
    right: ['🌼', '🪔', '🌺', '🏹'],
    particles: ['🌸', '✨', '🌼', '🌺', '💫'],
    accent: '#f97316',
    secondary: '#facc15',
  },
  'raksha-bandhan': {
    left: ['🧵', '🌸', '💝', '✨'],
    right: ['🎀', '💖', '✨', '🧵'],
    particles: ['✨', '💝', '🌸', '🎀', '💖'],
    accent: '#f43f5e',
    secondary: '#fbbf24',
  },
  janmashtami: {
    left: ['🦚', '🪈', '✨', '💙'],
    right: ['🌼', '🧈', '🦚', '✨'],
    particles: ['🦚', '✨', '💙', '🌼', '🪈'],
    accent: '#0284c7',
    secondary: '#10b981',
  },
  'ganesh-chaturthi': {
    left: ['🌺', '🐘', '🪔', '✨'],
    right: ['🪔', '🌼', '🍬', '🌺'],
    particles: ['🌺', '✨', '🌼', '🍬', '💫'],
    accent: '#ea580c',
    secondary: '#facc15',
  },
  navaratri: {
    left: ['🪔', '🌺', '💃', '✨'],
    right: ['✨', '🌺', '🥁', '🪔'],
    particles: ['✨', '🌺', '🌸', '💃', '🥁'],
    accent: '#e11d48',
    secondary: '#f59e0b',
  },
  dussehra: {
    left: ['🏹', '🌼', '🔥', '✨'],
    right: ['✨', '🌼', '🪔', '🏹'],
    particles: ['🌼', '✨', '🌺', '🍂', '💫'],
    accent: '#f59e0b',
    secondary: '#dc2626',
  },
  diwali: {
    left: ['🪔', '✨', '🎆', '💫'],
    right: ['💫', '🎇', '✨', '🪔'],
    particles: ['🪔', '✨', '🎆', '🎇', '💫'],
    accent: '#fbbf24',
    secondary: '#f97316',
  },
};

/**
 * Shared festival click-effect configuration. Every registered festival gets
 * its own particle vocabulary and accent colours from FESTIVAL_GARLAND above,
 * with compact budgets for the popup and slightly richer budgets for the
 * dashboard. One lightweight delegated engine consumes these values.
 */
export interface FestivalClickEffect {
  emojis: readonly string[];
  colors: readonly string[];
  particleSize: { page: number; popup: number };
  durationMs: { page: number; popup: number };
  maxParticles: { page: number; popup: number };
  burstCount: { page: readonly [number, number]; popup: readonly [number, number] };
  cooldownMs: { page: number; popup: number };
  travelPx: { page: number; popup: number };
  intensity: { page: number; popup: number };
}

export const FESTIVAL_CLICK_EFFECTS: Record<FestivalId, FestivalClickEffect> = Object.fromEntries(
  (Object.keys(FESTIVAL_GARLAND) as FestivalId[]).map((id) => {
    const decor = FESTIVAL_GARLAND[id];
    return [
      id,
      {
        emojis: decor.particles,
        colors: [decor.accent, decor.secondary],
        particleSize: { page: 15, popup: 11 },
        durationMs: { page: 680, popup: 500 },
        maxParticles: { page: 48, popup: 20 },
        burstCount: { page: [5, 8] as const, popup: [3, 4] as const },
        cooldownMs: { page: 250, popup: 300 },
        travelPx: { page: 58, popup: 24 },
        intensity: { page: 0.9, popup: 0.55 },
      },
    ];
  }),
) as unknown as Record<FestivalId, FestivalClickEffect>;

/** Clamp a particle's travel so a popup burst never overflows its bounds. */
export function clampBurstDelta(
  x: number,
  y: number,
  dx: number,
  dy: number,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
): { dx: number; dy: number } {
  return {
    dx: Math.max(minX - x, Math.min(maxX - x, dx)),
    dy: Math.max(minY - y, Math.min(maxY - y, dy)),
  };
}

/** Popup threads stay in the requested 18-36px range with a natural stagger. */
export const POPUP_DROP_LENGTHS = [20, 34, 24, 30] as const;

/** Dashboard threads share the 18-36px range, tuned to clear compact headers. */
export const PAGE_DROP_LENGTHS = [18, 28, 34, 22] as const;

export interface PopupGarlandRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface PopupGarlandPlacement {
  /** Index into the interleaved drop order (left 0, right 0, left 1, …). */
  index: number;
  x: number;
}

export interface PopupGarlandLayout {
  placements: PopupGarlandPlacement[];
  hidden: number[];
}

export interface PopupGarlandLayoutInput {
  viewportWidth: number;
  itemWidths: readonly number[];
  blockedRects: readonly PopupGarlandRect[];
  /** Vertical extent occupied by the hanging ornaments; controls below are irrelevant. */
  bandBottom?: number;
  gap?: number;
  edgeCushion?: number;
}

/**
 * Pure popup garland placement planner. It subtracts the measured header
 * controls, greeting and branding from the available top band and packs as
 * many ornaments as fit into the remaining safe intervals. Ornaments that do
 * not fit are hidden instead of overlapping or clipping interactive UI.
 */
export function planPopupGarlandLayout({
  viewportWidth,
  itemWidths,
  blockedRects,
  bandBottom = 64,
  gap = 3,
  edgeCushion = 1,
}: PopupGarlandLayoutInput): PopupGarlandLayout {
  const width = Math.max(0, viewportWidth);
  const eps = 0.01;
  const blocked: Array<[number, number]> = [];
  for (const rect of blockedRects) {
    if (![rect.left, rect.right, rect.top, rect.bottom].every(Number.isFinite)) continue;
    if (rect.right <= 0 || rect.left >= width) continue;
    if (rect.bottom > 0 && rect.top >= bandBottom) continue;
    const left = Math.max(0, rect.left - edgeCushion);
    const right = Math.min(width, rect.right + edgeCushion);
    if (right > left) blocked.push([left, right]);
  }
  blocked.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged: Array<[number, number]> = [];
  for (const interval of blocked) {
    const last = merged[merged.length - 1];
    if (last && interval[0] <= last[1] + eps) last[1] = Math.max(last[1], interval[1]);
    else merged.push([interval[0], interval[1]]);
  }

  const safe: Array<[number, number]> = [];
  let cursor = 0;
  for (const [left, right] of merged) {
    if (left - cursor > eps) safe.push([cursor, left]);
    cursor = Math.max(cursor, right);
  }
  if (width - cursor > eps) safe.push([cursor, width]);

  const groups = safe.map(([start, end]) => ({
    start,
    end,
    used: 0,
    items: [] as Array<{ index: number; width: number }>,
  }));

  const hidden: number[] = [];
  for (let index = 0; index < itemWidths.length; index += 1) {
    const itemWidth = Math.max(0, itemWidths[index]);
    if (itemWidth <= 0) {
      hidden.push(index);
      continue;
    }
    let placed = false;
    for (const group of groups) {
      const needed = (group.items.length > 0 ? gap : 0) + itemWidth;
      if (group.used + needed <= group.end - group.start + eps) {
        group.items.push({ index, width: itemWidth });
        group.used += needed;
        placed = true;
        break;
      }
    }
    if (!placed) hidden.push(index);
  }

  const placements: PopupGarlandPlacement[] = [];
  for (const group of groups) {
    if (group.items.length === 0) continue;
    let x = group.start + Math.max(0, group.end - group.start - group.used) / 2;
    for (const item of group.items) {
      placements.push({ index: item.index, x: Math.round(x * 100) / 100 });
      x += item.width + gap;
    }
  }
  placements.sort((a, b) => a.index - b.index);
  return { placements, hidden };
}

/**
 * Targets that must never emit festive click particles: editable fields,
 * selected/copied text, destructive or authentication controls, error recovery
 * and sensitive privacy surfaces. Interactive ordinary buttons, links, cards,
 * the Aqua logo and empty space remain eligible.
 */
const EXCLUDED_CLICK_SELECTOR = [
  'input:not([type="checkbox"]):not([type="radio"]):not([type="range"])',
  'textarea',
  'option',
  '[contenteditable]',
  'code',
  'pre',
  '[data-aqua-no-festival]',
  '.festival-garland',
  '.seasonal-greeting-pill',
  '.logout-btn',
  '.btn-disconnect',
  '.gh-connect-btn',
  '.confirm-dialog',
  '.confirm-actions',
  '.confirm-danger-btn',
  '.confirm-cancel-btn',
  '.repo-reconnect-action',
  '.popup-recovery-card',
  '.popup-recovery-action',
  '.repository-recovery',
  '.repository-alert',
  '.repository-alert-slot',
  '.auth-recovery-copy',
  '.auth-needs-attention',
  '.gh-oauth-box',
  '.glass-loader',
  '.privacy-zone',
  '.popup-privacy-shell',
  '.pz-topbar',
  '.pz-hero-card',
  '.pz-grid',
  '.pz-site-card',
  '.pz-credit',
  '.sensitive',
  '[data-sensitive]',
  '.secret',
  '[data-secret]',
  'button:disabled',
  '[disabled]',
  '[aria-disabled="true"]',
].join(',');

const DESTRUCTIVE_OR_AUTH_LABEL =
  /\b(log\s*out|logout|disconnect|reconnect|delete|remove|destroy|clear\s+pending|authorize|sign\s*in|sign\s*out|connect\s+(?:with\s+)?github|switch\s+github|retry|reset)\b/i;

const CRITICAL_INTERACTION_SELECTOR = [
  '.popup-recovery-card',
  '.repository-recovery',
  '.repository-alert',
  '.confirm-dialog',
  '[role="alertdialog"]',
  '[data-aqua-no-festival]',
].join(',');

export function isFestivalClickEligible(
  target: EventTarget | null,
  selectionText = '',
  detail = 1,
): boolean {
  // Keyboard-activated clicks (detail 0) keep their normal accessible path
  // without adding decorative particles.
  if (detail === 0) return false;
  if (selectionText.trim().length > 0) return false;
  if (typeof Element === 'undefined' || !(target instanceof Element)) return false;
  if (target.closest(EXCLUDED_CLICK_SELECTOR)) return false;
  const action = target.closest('button, a, [role="button"], [role="link"], summary');
  if (action) {
    if (action.matches(':disabled, [disabled], [aria-disabled="true"]')) return false;
    const label = (
      action.getAttribute('aria-label') ??
      action.getAttribute('title') ??
      action.textContent ??
      ''
    ).trim();
    if (DESTRUCTIVE_OR_AUTH_LABEL.test(label)) return false;
  }
  return true;
}

const POPUP_BLOCKED_SELECTOR = [
  '.popup-header-actions',
  '.popup-settings-btn',
  '.seasonal-greeting-pill',
  '.whats-new-trigger',
  '.pending-alert-pill',
  '.popup-header-wrap img[alt="Aqua"]',
  '.popup-brand-tagline',
].join(',');

const POPUP_GARLAND_BAND_BOTTOM = 64;

export function mountFestivalCorners(
  host: HTMLElement,
  event: SeasonalEvent,
  variant: WinterVariant,
): { dispose: () => void } {
  const festivalId = (event.festival ?? 'christmas') as FestivalId;
  const decor = FESTIVAL_GARLAND[festivalId] ?? FESTIVAL_GARLAND.christmas;
  const isPopup = variant === 'popup';

  const garland = document.createElement('div');
  garland.className = `festival-garland${isPopup ? ' is-popup' : ''}`;
  garland.setAttribute('aria-hidden', 'true');
  garland.style.setProperty('--festival-accent', decor.accent);
  garland.style.setProperty('--festival-secondary', decor.secondary);
  if (isPopup && festivalId === 'christmas') {
    garland.classList.add('has-snow-patches');
  }
  if (isPopup) garland.classList.add('is-safe-layout');

  const clickEffect = FESTIVAL_CLICK_EFFECTS[festivalId] ?? FESTIVAL_CLICK_EFFECTS.christmas;
  const surface = isPopup ? 'popup' : 'page';
  const burstNodes = new Set<HTMLElement>();
  const burstTimers = new Map<HTMLElement, number>();
  let lastBurstAt = Number.NEGATIVE_INFINITY;
  let disposed = false;

  const prefersReducedMotion = () =>
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const removeBurstNode = (element: HTMLElement) => {
    const timer = burstTimers.get(element);
    if (timer !== undefined) window.clearTimeout(timer);
    burstTimers.delete(element);
    burstNodes.delete(element);
    element.remove();
  };

  const emitBurst = (x: number, y: number, requestedCount?: number) => {
    if (disposed || prefersReducedMotion()) return;
    const now = performance.now();
    if (now - lastBurstAt < clickEffect.cooldownMs[surface]) return;
    lastBurstAt = now;

    const [minCount, maxCount] = clickEffect.burstCount[surface];
    const rawCount =
      requestedCount ?? Math.round(minCount + Math.random() * (maxCount - minCount));
    const count = Math.max(minCount, Math.min(maxCount, rawCount));
    const maxParticles = clickEffect.maxParticles[surface];
    while (burstNodes.size + count > maxParticles && burstNodes.size > 0) {
      const oldest = burstNodes.values().next().value as HTMLElement | undefined;
      if (!oldest) break;
      removeBurstNode(oldest);
    }
    if (burstNodes.size + count > maxParticles) return;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const pad = isPopup ? 8 : 12;
    const startX = Math.max(pad, Math.min(viewportWidth - pad, x));
    const startY = Math.max(pad, Math.min(viewportHeight - pad, y));
    const minX = pad;
    const minY = pad;
    const maxX = Math.max(pad, viewportWidth - pad);
    const maxY = Math.max(pad, viewportHeight - pad);
    const travel = clickEffect.travelPx[surface];
    const duration = clickEffect.durationMs[surface];

    for (let i = 0; i < count; i += 1) {
      const el = document.createElement('span');
      el.className = 'festival-burst-particle';
      el.dataset.aquaFestivalBurst = festivalId;
      el.setAttribute('aria-hidden', 'true');
      el.textContent = clickEffect.emojis[i % clickEffect.emojis.length];

      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
      const distance =
        travel * (0.55 + Math.random() * 0.65) * (0.7 + clickEffect.intensity[surface] * 0.4);
      const rawDx = Math.cos(angle) * distance;
      const rawDy = Math.sin(angle) * distance - (isPopup ? 4 : 10);
      const { dx, dy } = clampBurstDelta(
        startX,
        startY,
        rawDx,
        rawDy,
        minX,
        minY,
        maxX,
        maxY,
      );
      const size = clickEffect.particleSize[surface] * (0.78 + Math.random() * 0.45);
      const particleDuration = duration + Math.round((Math.random() - 0.5) * 100);

      el.style.left = `${startX}px`;
      el.style.top = `${startY}px`;
      el.style.setProperty('--bx', `${Math.round(dx)}px`);
      el.style.setProperty('--by', `${Math.round(dy)}px`);
      el.style.setProperty('--burst-size', `${size.toFixed(1)}px`);
      el.style.setProperty('--burst-dur', `${particleDuration}ms`);
      el.style.setProperty('--burst-color', clickEffect.colors[i % clickEffect.colors.length]);
      el.style.setProperty('--burst-rot', `${Math.round(Math.random() * 160 - 80)}deg`);
      document.body.appendChild(el);
      burstNodes.add(el);
      const timer = window.setTimeout(() => {
        burstTimers.delete(el);
        burstNodes.delete(el);
        el.remove();
      }, particleDuration + 40);
      burstTimers.set(el, timer);
    }
  };

  const leftDrops: HTMLElement[] = [];
  const rightDrops: HTMLElement[] = [];
  const buildCluster = (side: 'left' | 'right', items: readonly string[]) => {
    const cluster = document.createElement('div');
    cluster.className = `festival-garland-cluster festival-garland-${side}`;
    const targetDrops = side === 'left' ? leftDrops : rightDrops;
    items.forEach((symbol, index) => {
      const drop = document.createElement('div');
      drop.className = 'festival-drop';
      drop.style.setProperty(
        '--drop-len',
        `${isPopup ? POPUP_DROP_LENGTHS[index % POPUP_DROP_LENGTHS.length] : PAGE_DROP_LENGTHS[index % PAGE_DROP_LENGTHS.length]}px`,
      );
      drop.style.setProperty('--sway-delay', `${index * 0.35}s`);

      const cord = document.createElement('span');
      cord.className = 'festival-drop-cord';
      const charm = document.createElement('span');
      charm.className = 'festival-drop-charm';
      if (symbol === '🇮🇳') {
        charm.innerHTML =
          '<svg width="24" height="16" viewBox="0 0 24 16" aria-hidden="true" style="display:block;border-radius:2px;box-shadow:0 1px 3px rgba(0,0,0,0.35);">' +
          '<rect width="24" height="5.33" fill="#FF9933"/>' +
          '<rect y="5.33" width="24" height="5.34" fill="#FFFFFF"/>' +
          '<rect y="10.67" width="24" height="5.33" fill="#138808"/>' +
          '<circle cx="12" cy="8" r="2" fill="none" stroke="#000080" stroke-width="0.65"/>' +
          '<circle cx="12" cy="8" r="0.55" fill="#000080"/>' +
          '</svg>';
      } else {
        charm.textContent =
          event.festival === 'new-year' && symbol === '2027'
            ? String(getNewYearTargetYear(new Date()))
            : symbol;
      }

      drop.appendChild(cord);
      drop.appendChild(charm);

      const triggerSwing = () => {
        drop.classList.remove('is-swinging');
        void drop.offsetWidth;
        drop.classList.add('is-swinging');
      };
      drop.addEventListener('pointerenter', triggerSwing);
      drop.addEventListener('pointerdown', triggerSwing);
      drop.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerSwing();
        const rect = charm.getBoundingClientRect();
        emitBurst(
          rect.left + rect.width / 2,
          rect.top + rect.height / 2,
          isPopup ? 4 : 6,
        );
      });

      targetDrops.push(drop);
      cluster.appendChild(drop);
    });
    return cluster;
  };

  garland.appendChild(buildCluster('left', decor.left));
  garland.appendChild(buildCluster('right', decor.right));
  host.appendChild(garland);

  const orderedDrops: HTMLElement[] = [];
  for (let index = 0; index < Math.max(leftDrops.length, rightDrops.length); index += 1) {
    if (leftDrops[index]) orderedDrops.push(leftDrops[index]);
    if (rightDrops[index]) orderedDrops.push(rightDrops[index]);
  }

  let layoutFrame = 0;
  let settleTimer = 0;
  let resizeObserver: ResizeObserver | null = null;
  let mutationObserver: MutationObserver | null = null;

  const layoutPopupGarland = () => {
    if (!isPopup || disposed) return;
    layoutFrame = 0;
    for (const drop of orderedDrops) {
      drop.style.display = 'flex';
      drop.style.position = '';
      drop.style.left = '';
      drop.style.top = '';
    }
    const garlandRect = garland.getBoundingClientRect();
    const viewportWidth = garlandRect.width > 0 ? garlandRect.width : window.innerWidth;
    const itemWidths = orderedDrops.map((drop) => drop.getBoundingClientRect().width);
    const blockedRects = Array.from(document.querySelectorAll<HTMLElement>(POPUP_BLOCKED_SELECTOR))
      .map((el) => el.getBoundingClientRect())
      .filter((rect) => rect.width > 0.5 && rect.height > 0.5)
      .map((rect) => ({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }));
    const plan = planPopupGarlandLayout({
      viewportWidth,
      itemWidths,
      blockedRects,
      bandBottom: POPUP_GARLAND_BAND_BOTTOM,
    });
    const placed = new Map(plan.placements.map((placement) => [placement.index, placement.x]));
    orderedDrops.forEach((drop, index) => {
      const x = placed.get(index);
      if (x === undefined) {
        drop.style.display = 'none';
        drop.style.position = '';
        drop.style.left = '';
        drop.style.top = '';
        return;
      }
      drop.style.display = 'flex';
      drop.style.position = 'absolute';
      drop.style.left = `${x}px`;
      drop.style.top = '0';
    });
  };

  const schedulePopupLayout = () => {
    if (!isPopup || disposed || layoutFrame) return;
    layoutFrame = requestAnimationFrame(() => layoutPopupGarland());
  };

  if (isPopup) {
    layoutPopupGarland();
    schedulePopupLayout();
    // Late hydration, font metrics and the compact header controls can settle
    // one or two frames after mount; run a final pass once they are stable.
    settleTimer = window.setTimeout(schedulePopupLayout, 250);
    document.fonts?.ready.then(() => {
      if (!disposed) schedulePopupLayout();
    }).catch(() => {});
    window.addEventListener('resize', schedulePopupLayout, { passive: true });
    window.addEventListener('orientationchange', schedulePopupLayout, { passive: true });
    const header = document.querySelector<HTMLElement>('.popup-header-wrap');
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(schedulePopupLayout);
      resizeObserver.observe(garland);
      if (header) {
        resizeObserver.observe(header);
        header.querySelectorAll<HTMLElement>(POPUP_BLOCKED_SELECTOR).forEach((el) => resizeObserver?.observe(el));
      }
    }
    if (header && typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(schedulePopupLayout);
      mutationObserver.observe(header, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['class', 'style'],
      });
    }
  }

  const onClick = (e: MouseEvent) => {
    const target = e.target as Element | null;
    if (target?.closest?.('.festival-drop-charm')) return;
    if (target?.closest?.(CRITICAL_INTERACTION_SELECTOR)) return;
    const selectionText = window.getSelection?.()?.toString() ?? '';
    if (!isFestivalClickEligible(target, selectionText, e.detail)) return;
    emitBurst(e.clientX, e.clientY);
  };
  document.addEventListener('click', onClick, { passive: true });

  const proximityRadius = isPopup ? 44 : 64;
  const lastProximitySwing = new WeakMap<HTMLElement, number>();
  const onPointerMove = (e: PointerEvent) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const drops = garland.querySelectorAll<HTMLElement>('.festival-drop');
    const rects = garland.getBoundingClientRect();
    const now = performance.now();
    drops.forEach((drop) => {
      if (drop.style.display === 'none') return;
      const charm = drop.querySelector<HTMLElement>('.festival-drop-charm');
      if (!charm) return;
      const rect = charm.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > rects.height || rect.right < 0 || rect.left > rects.width) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
      if (dist <= proximityRadius) {
        const last = lastProximitySwing.get(drop) ?? 0;
        if (now - last > 550) {
          lastProximitySwing.set(drop, now);
          drop.classList.remove('is-swinging');
          void drop.offsetWidth;
          drop.classList.add('is-swinging');
        }
      }
    });
  };
  document.addEventListener('pointermove', onPointerMove, { passive: true });

  return {
    dispose() {
      disposed = true;
      if (layoutFrame) {
        cancelAnimationFrame(layoutFrame);
        layoutFrame = 0;
      }
      if (settleTimer) {
        window.clearTimeout(settleTimer);
        settleTimer = 0;
      }
      if (isPopup) {
        window.removeEventListener('resize', schedulePopupLayout);
        window.removeEventListener('orientationchange', schedulePopupLayout);
      }
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      for (const [element, timer] of burstTimers) {
        window.clearTimeout(timer);
        element.remove();
      }
      for (const element of burstNodes) element.remove();
      burstNodes.clear();
      burstTimers.clear();
      document.removeEventListener('click', onClick);
      document.removeEventListener('pointermove', onPointerMove);
      garland.remove();
    },
  };
}
