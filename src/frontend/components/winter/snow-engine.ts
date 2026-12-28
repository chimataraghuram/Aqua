import type { WinterVariant } from './config';
import { drawFestivalTopGarland } from './seasonal/top-garland';
import type { SeasonalEvent } from './seasonal/types';
import {
  clamp,
  EFFECT_SURFACE_SELECTOR,
  elementRadius,
  mulberry32,
  roundedRectPath,
  smoothstep,
  TWO_PI,
  type Rect,
  type Theme,
  type ViewState,
} from './scene-shared';

type CapKind = 'card' | 'dialog' | 'site' | 'button';

interface Flake {
  x: number;
  y: number;
  z: number;
  r: number;
  fall: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  alpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
  pushX: number;
  pushY: number;
}

interface CapProfile {
  lumps: Array<{ center: number; spread: number; amp: number }>;
  edgeLeft: number;
  edgeRight: number;
  base: number;
  noisePhase: number;
  sparkleSeed: number;
}

interface BrushHole {
  /** CSS pixels relative to the target's top-left corner. */
  x: number;
  y: number;
  r: number;
  alpha: number;
  /** 1 = freshly brushed, 0 = fully regrown snow. */
  life: number;
}

interface CapElementState {
  seed: number;
  profile: CapProfile;
  holes: BrushHole[];
}

interface CapTarget {
  el: Element;
  seed: number;
  profile: CapProfile;
  holes: BrushHole[];
  kind: CapKind;
  rect: Rect;
  radius: number;
  maxHeight: number;
  sprite: HTMLCanvasElement | null;
  spriteKey: string;
}

interface SnowFragment {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  phase: number;
}

const CAP_SELECTOR = EFFECT_SURFACE_SELECTOR;

function createCapProfile(seed: number): CapProfile {
  const rng = mulberry32(seed * 1664525 + 1013904223);
  const lumps: CapProfile['lumps'] = [];
  const count = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < count; i++) {
    lumps.push({
      center: 0.13 + rng() * 0.74,
      spread: 0.055 + rng() * 0.13,
      amp: 0.42 + rng() * 0.58,
    });
  }
  // One broader central drift makes the snow look settled rather than dotted.
  lumps.push({
    center: 0.32 + rng() * 0.36,
    spread: 0.14 + rng() * 0.11,
    amp: 0.72 + rng() * 0.32,
  });
  return {
    lumps,
    edgeLeft: 0.015 + rng() * 0.04,
    edgeRight: 0.015 + rng() * 0.04,
    base: 0.08 + rng() * 0.1,
    noisePhase: rng() * TWO_PI,
    sparkleSeed: Math.floor(rng() * 0x7fffffff),
  };
}

function capThickness(profile: CapProfile, t: number): number {
  if (t <= profile.edgeLeft || t >= 1 - profile.edgeRight) return 0;
  const edgeRamp = 0.05;
  const left = smoothstep((t - profile.edgeLeft) / edgeRamp);
  const right = smoothstep((1 - profile.edgeRight - t) / edgeRamp);
  const envelope = Math.min(left, right);
  // Use the tallest drift instead of summing every lump so gaps stay thin and
  // the settled snow reads as an irregular bank rather than a straight border.
  let tallest = 0;
  let total = 0;
  for (const lump of profile.lumps) {
    const delta = (t - lump.center) / lump.spread;
    const gaussian = lump.amp * Math.exp(-0.5 * delta * delta);
    if (gaussian > tallest) tallest = gaussian;
    total += gaussian;
  }
  let value =
    profile.base +
    tallest * 0.84 +
    clamp(total - tallest, 0, 1) * 0.1 +
    0.13 * Math.sin(t * 23 + profile.noisePhase) +
    0.085 * Math.sin(t * 57 + profile.noisePhase * 1.7) +
    0.05 * Math.sin(t * 97 + profile.noisePhase * 0.6);
  value = clamp(value, 0.02, 1.18);
  // A few gentle drifts thin out to almost nothing along the edge.
  const valley = Math.max(
    0,
    Math.sin(t * 11 + profile.noisePhase * 1.3) * Math.sin(t * 6.3 + profile.noisePhase),
  );
  value *= 1 - valley * 0.32;
  return Math.max(0, value) * envelope;
}

function capKind(el: Element): CapKind {
  if (el.matches('button, .cta-sync-btn')) return 'button';
  if (el.matches('dialog, .confirm-dialog')) return 'dialog';
  if (el.matches('.pz-site-card')) return 'site';
  return 'card';
}

function capMaxHeight(
  kind: CapKind,
  width: number,
  variant: WinterVariant,
  maxHeightScale: number,
): number {
  const compactFactor = variant === 'popup' ? 0.88 : 1;
  let base: number;
  if (kind === 'button') base = clamp(width * 0.013, 2.1, 3.2);
  else if (kind === 'dialog') base = clamp(width * 0.0105, 3.2, 5.5);
  else if (kind === 'site') base = clamp(width * 0.021, 2.4, 4.1);
  else base = clamp(width * 0.0185, 2.8, 5.4);
  return Math.max(0, base * compactFactor * maxHeightScale);
}

function createFlakeSprite(theme: Theme): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = 64;
  sprite.height = 64;
  const ctx = sprite.getContext('2d');
  if (!ctx) return sprite;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (theme === 'dark') {
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.28, 'rgba(248,252,255,0.97)');
    gradient.addColorStop(0.5, 'rgba(203,234,255,0.66)');
    gradient.addColorStop(0.76, 'rgba(125,211,252,0.22)');
    gradient.addColorStop(1, 'rgba(125,211,252,0)');
  } else {
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.38, 'rgba(248,252,255,0.98)');
    gradient.addColorStop(0.62, 'rgba(186,218,248,0.78)');
    gradient.addColorStop(0.84, 'rgba(100,149,205,0.34)');
    gradient.addColorStop(1, 'rgba(100,149,205,0)');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return sprite;
}

export interface WinterSceneOptions {
  variant: WinterVariant;
  event: SeasonalEvent;
}

type Dispose = () => void;

export function createWinterScene(
  host: HTMLDivElement,
  canvas: HTMLCanvasElement,
  options: WinterSceneOptions,
): Dispose {
  const { variant, event } = options;
  const particleConfig = event.particles;
  const interactionConfig = event.interaction;
  const accumulationConfig = event.accumulation;
  const accessibilityConfig = event.accessibility;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return () => {};

  const motionQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  let stopped = false;
  let reduced = accessibilityConfig.respectsReducedMotion && Boolean(motionQuery?.matches);
  let frameId = 0;
  let staticFrameId = 0;
  let running = false;
  let lastFrameTime = 0;
  let lastStructureSync = 0;
  let lastTargetRefresh = 0;
  let disposed = false;
  let elapsedSeconds = 0;

  let theme: Theme = document.body.classList.contains('dark') ? 'dark' : 'light';
  let modalDialog: HTMLDialogElement | null = null;
  let view: ViewState = { left: 0, top: 0, width: 0, height: 0, dpr: 1 };
  let hasView = false;

  let flakes: Flake[] = [];
  let fragments: SnowFragment[] = [];
  let fragmentCursor = 0;
  let activeCaps: CapTarget[] = [];
  let holesVersion = 0;
  const capSpriteCache = new Map<string, HTMLCanvasElement>();
  const capStateMap = new WeakMap<Element, CapElementState>();
  let seedCounter = 1;
  const maxHeightScale = Math.max(0, accumulationConfig.maxHeightScale);
  const reducedMotionHidden = () =>
    reduced && accessibilityConfig.reducedMotionMode === 'none';

  const flakeSprites: Record<Theme, HTMLCanvasElement> = {
    light: createFlakeSprite('light'),
    dark: createFlakeSprite('dark'),
  };

  let targetsDirty = true;
  let structureDirty = true;
  let rectsDirty = true;
  let layoutDirty = true;

  const pointer = {
    x: -9999,
    y: -9999,
    active: false,
    strength: 0,
    vx: 0,
    vy: 0,
    prevX: 0,
    prevY: 0,
    hasPrev: false,
    lastMoveAt: 0,
  };

  const getTheme = (): Theme =>
    document.body.classList.contains('dark') ? 'dark' : 'light';

  const resetPointerSegment = () => {
    pointer.hasPrev = false;
    pointer.vx = 0;
    pointer.vy = 0;
  };

  const setPointerInactive = () => {
    pointer.active = false;
    resetPointerSegment();
  };

  const pointerInfluenceRadius = () => {
    const base =
      variant === 'popup'
        ? clamp(Math.min(view.width, view.height) * 0.28, 64, 96)
        : clamp(Math.min(view.width, view.height) * 0.16, 86, 128);
    return Math.max(8, base * Math.max(0, interactionConfig.pointerRadiusScale));
  };

  const desiredFlakeCount = () => {
    if (view.width <= 0 || view.height <= 0) return 0;
    const area = view.width * view.height;
    const budget = particleConfig.budgets[variant] ?? particleConfig.budgets.page;
    const base = clamp(
      Math.round((area / Math.max(400, budget.areaPerParticle)) * Math.max(0, particleConfig.densityScale)),
      Math.max(0, budget.min),
      Math.max(0, budget.max),
    );
    const scaled = reduced ? Math.max(8, Math.ceil(base * 0.65)) : base;
    return Math.min(scaled, Math.max(0, budget.max));
  };

  const spawnFlake = (anywhere: boolean): Flake => {
    const depthBias = Math.pow(Math.random(), 1.45);
    const z = depthBias;
    const scale = (variant === 'popup' ? 0.92 : 1) * Math.max(0.1, particleConfig.sizeScale);
    const r = (0.92 + z * 2.35 + Math.random() * 0.25) * scale;
    const pad = r + 4;
    const x = Math.random() * Math.max(view.width, 1);
    const y = anywhere
      ? Math.random() * Math.max(view.height, 1)
      : -pad - Math.random() * Math.max(view.height * 0.12, 24);
    return {
      x,
      y,
      z,
      r,
      fall:
        (16 + z * 42 + Math.random() * 9) *
        (variant === 'popup' ? 0.95 : 1) *
        Math.max(0.1, particleConfig.speedScale),
      driftAmp: (4 + z * 13 + Math.random() * 5) * Math.max(0, particleConfig.driftScale),
      driftFreq: 0.38 + Math.random() * 0.82,
      phase: Math.random() * TWO_PI,
      alpha: clamp(
        (0.3 + z * 0.48 + Math.random() * 0.12) * Math.max(0, particleConfig.opacityScale),
        0.05,
        1,
      ),
      twinklePhase: Math.random() * TWO_PI,
      twinkleSpeed: 0.55 + Math.random() * 1.15,
      pushX: 0,
      pushY: 0,
    };
  };

  const sortFlakesByDepth = () => {
    flakes.sort((a, b) => a.z - b.z);
  };

  const resizePopulation = (reset: boolean) => {
    const count = desiredFlakeCount();
    if (count <= 0) {
      flakes = [];
      return;
    }
    if (reset || flakes.length === 0) {
      flakes = Array.from({ length: count }, () => spawnFlake(true));
      sortFlakesByDepth();
      return;
    }
    if (flakes.length > count) {
      flakes.length = count;
    } else if (flakes.length < count) {
      for (let i = flakes.length; i < count; i++) flakes.push(spawnFlake(false));
      sortFlakesByDepth();
    }
  };

  const rescaleFlakes = (oldWidth: number, oldHeight: number) => {
    if (oldWidth > 0 && oldHeight > 0) {
      const sx = view.width / oldWidth;
      const sy = view.height / oldHeight;
      for (const flake of flakes) {
        flake.x *= sx;
        flake.y *= sy;
      }
    }
  };

  const findModalDialog = (): HTMLDialogElement | null => {
    const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog[open]');
    for (let i = dialogs.length - 1; i >= 0; i--) {
      const dialog = dialogs[i];
      if (dialog.getClientRects().length === 0) continue;
      let isModal = true;
      try {
        isModal = dialog.matches(':modal');
      } catch {
        isModal = true;
      }
      if (isModal) return dialog;
    }
    return null;
  };

  const detachModalStyles = () => {
    host.classList.remove('is-modal');
    host.style.top = '';
    host.style.left = '';
    host.style.width = '';
    host.style.height = '';
  };

  const attachHost = (): boolean => {
    const nextDialog = findModalDialog();
    if (nextDialog) {
      if (host.parentElement !== nextDialog) {
        host.classList.add('is-modal');
        host.style.top = `${nextDialog.scrollTop}px`;
        host.style.left = `${nextDialog.scrollLeft}px`;
        host.style.width = `${Math.max(nextDialog.clientWidth, 1)}px`;
        host.style.height = `${Math.max(nextDialog.clientHeight, 1)}px`;
        nextDialog.appendChild(host);
      }
      if (modalDialog !== nextDialog) {
        modalDialog = nextDialog;
        resetPointerSegment();
        return true;
      }
      return false;
    }
    const changed = modalDialog !== null || host.parentElement !== document.body;
    if (changed) {
      modalDialog = null;
      resetPointerSegment();
      detachModalStyles();
      document.body.appendChild(host);
    }
    return changed;
  };

  const positionModalHost = () => {
    if (!modalDialog) return;
    if (host.parentElement !== modalDialog) {
      modalDialog.appendChild(host);
    }
    const width = Math.max(modalDialog.clientWidth, 1);
    const height = Math.max(modalDialog.clientHeight, 1);
    const nextTop = `${modalDialog.scrollTop}px`;
    const nextLeft = `${modalDialog.scrollLeft}px`;
    const nextWidth = `${width}px`;
    const nextHeight = `${height}px`;
    if (
      host.style.top !== nextTop ||
      host.style.left !== nextLeft ||
      host.style.width !== nextWidth ||
      host.style.height !== nextHeight
    ) {
      host.style.top = nextTop;
      host.style.left = nextLeft;
      host.style.width = nextWidth;
      host.style.height = nextHeight;
    }
  };

  const measureView = (): { resized: boolean; oldWidth: number; oldHeight: number } => {
    const oldWidth = view.width;
    const oldHeight = view.height;
    let left = 0;
    let top = 0;
    let width = Math.max(window.innerWidth, 1);
    let height = Math.max(window.innerHeight, 1);

    if (modalDialog) {
      positionModalHost();
    }

    const rect = host.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      left = rect.left;
      top = rect.top;
      width = rect.width;
      height = rect.height;
    }

    const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    const prevDpr = view.dpr;
    const pixelWidth = Math.max(1, Math.round(width * dpr));
    const pixelHeight = Math.max(1, Math.round(height * dpr));
    let resized = !hasView || Math.abs(width - oldWidth) > 0.5 || Math.abs(height - oldHeight) > 0.5;
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
      resized = true;
    }
    if (prevDpr !== dpr) {
      capSpriteCache.clear();
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view = { left, top, width, height, dpr };
    hasView = true;
    return { resized, oldWidth, oldHeight };
  };

  const capSeedFor = (el: Element) => {
    let state = capStateMap.get(el);
    if (!state) {
      const seed = seedCounter++;
      state = { seed, profile: createCapProfile(seed), holes: [] };
      capStateMap.set(el, state);
    }
    return state;
  };

  const seasonAmount = () => {
    if (!accumulationConfig.enabled || maxHeightScale <= 0) return 0;
    if (reduced) return 0.9;
    const initial = clamp(accumulationConfig.initialAmount, 0, 1);
    const ramp = Math.max(0.001, accumulationConfig.rampSeconds);
    const progress = smoothstep(elapsedSeconds / ramp);
    return clamp(initial + (1 - initial) * progress, 0, 1);
  };

  const isTopEdgeOccluded = (el: Element, rect: Rect): boolean => {
    const clientTop = rect.y + view.top + Math.min(3, rect.h / 4);
    if (clientTop < 0 || clientTop >= window.innerHeight) return false;
    // Skip caps for cards covered by a backdrop, dialog, panel, or menu.
    // Sampling a few points along the top edge keeps the check cheap.
    for (const fraction of [0.2, 0.5, 0.8]) {
      const clientX = rect.x + view.left + rect.w * fraction;
      if (clientX < 0 || clientX >= window.innerWidth) continue;
      const hit = document.elementFromPoint(clientX, clientTop);
      if (hit && hit !== el && !el.contains(hit)) return true;
    }
    return false;
  };

  const isTargetEligible = (el: Element, rect: Rect): boolean => {
    // These are layout wrappers, not physical surfaces. Capping both the
    // shell and its nested header creates overlapping snow strips above the
    // logo and garland, including a clipped strip at the viewport boundary.
    if (variant === 'popup' && el.matches('.popup-shell, .popup-header-wrap')) return false;
    if (rect.w < 36 || rect.h < 16) return false;
    if (rect.x + rect.w <= 1 || rect.x >= view.width - 1) return false;
    if (rect.y + rect.h <= 1 || rect.y >= view.height - 1) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') {
      return false;
    }
    const opacity = parseFloat(style.opacity);
    if (Number.isFinite(opacity) && opacity < 0.15) return false;
    if (isTopEdgeOccluded(el, rect)) return false;
    return true;
  };

  const buildCapTarget = (el: Element, rect: Rect): CapTarget => {
    const state = capSeedFor(el);
    const kind = capKind(el);
    const radius = elementRadius(el, rect);
    return {
      el,
      seed: state.seed,
      profile: state.profile,
      holes: state.holes,
      kind,
      rect,
      radius,
      maxHeight: capMaxHeight(kind, rect.w, variant, maxHeightScale),
      sprite: null,
      spriteKey: '',
    };
  };

  const traceSnowPath = (
    ctx2d: CanvasRenderingContext2D,
    width: number,
    points: Array<{ x: number; y: number }>,
  ) => {
    const reversed = points.slice().reverse();
    ctx2d.beginPath();
    ctx2d.moveTo(-1, -1);
    ctx2d.lineTo(width + 1, -1);
    ctx2d.lineTo(width + 1, reversed[0].y);
    ctx2d.lineTo(reversed[0].x, reversed[0].y);
    for (let i = 1; i < reversed.length - 1; i++) {
      const point = reversed[i];
      const next = reversed[i + 1];
      const midX = (point.x + next.x) / 2;
      const midY = (point.y + next.y) / 2;
      ctx2d.quadraticCurveTo(point.x, point.y, midX, midY);
    }
    const last = reversed[reversed.length - 1];
    ctx2d.lineTo(last.x, last.y);
    ctx2d.closePath();
  };

  const traceLowerEdge = (
    ctx2d: CanvasRenderingContext2D,
    points: Array<{ x: number; y: number }>,
  ) => {
    const reversed = points.slice().reverse();
    ctx2d.beginPath();
    ctx2d.moveTo(reversed[0].x, reversed[0].y);
    for (let i = 1; i < reversed.length - 1; i++) {
      const point = reversed[i];
      const next = reversed[i + 1];
      const midX = (point.x + next.x) / 2;
      const midY = (point.y + next.y) / 2;
      ctx2d.quadraticCurveTo(point.x, point.y, midX, midY);
    }
    const last = reversed[reversed.length - 1];
    ctx2d.lineTo(last.x, last.y);
  };

  const renderCapSprite = (target: CapTarget): HTMLCanvasElement => {
    const width = Math.max(1, target.rect.w);
    const height = Math.max(1, target.rect.h);
    const maxHeight = target.maxHeight;
    const stripHeight = Math.min(height, maxHeight + 4.5);
    const dpr = view.dpr;
    const sprite = document.createElement('canvas');
    sprite.width = Math.max(1, Math.round(width * dpr));
    sprite.height = Math.max(1, Math.round(stripHeight * dpr));
    const spriteCtx = sprite.getContext('2d');
    if (!spriteCtx) return sprite;

    spriteCtx.scale(sprite.width / width, sprite.height / stripHeight);
    spriteCtx.save();
    roundedRectPath(spriteCtx, 0, 0, width, height, target.radius);
    spriteCtx.clip();

    const sampleCount = clamp(Math.ceil(width / 6), 24, 110);
    const points: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= sampleCount; i++) {
      const t = i / sampleCount;
      const thickness = capThickness(target.profile, t) * maxHeight;
      points.push({ x: t * width, y: Math.min(stripHeight - 1, Math.max(0.15, thickness + 0.2)) });
    }

    const shadowColor = theme === 'dark'
      ? 'rgba(2, 6, 23, 0.45)'
      : 'rgba(30, 64, 138, 0.22)';

    spriteCtx.save();
    spriteCtx.translate(0, 1.35);
    traceSnowPath(spriteCtx, width, points);
    spriteCtx.fillStyle = shadowColor;
    spriteCtx.fill();
    spriteCtx.restore();

    const fillGradient = spriteCtx.createLinearGradient(0, -1, 0, maxHeight + 2.5);
    if (theme === 'dark') {
      fillGradient.addColorStop(0, 'rgba(255, 255, 255, 0.97)');
      fillGradient.addColorStop(0.52, 'rgba(234, 246, 255, 0.91)');
      fillGradient.addColorStop(1, 'rgba(157, 207, 241, 0.72)');
    } else {
      fillGradient.addColorStop(0, 'rgba(255, 255, 255, 0.99)');
      fillGradient.addColorStop(0.52, 'rgba(235, 245, 255, 0.96)');
      fillGradient.addColorStop(1, 'rgba(168, 208, 242, 0.88)');
    }
    traceSnowPath(spriteCtx, width, points);
    spriteCtx.fillStyle = fillGradient;
    spriteCtx.fill();

    traceLowerEdge(spriteCtx, points);
    spriteCtx.strokeStyle = theme === 'dark'
      ? 'rgba(191, 232, 255, 0.62)'
      : 'rgba(100, 150, 205, 0.56)';
    spriteCtx.lineWidth = theme === 'dark' ? 0.65 : 0.85;
    spriteCtx.stroke();

    if (width > 70) {
      const sparkleRng = mulberry32(target.profile.sparkleSeed);
      const sparkleCount = 3 + Math.floor(sparkleRng() * 3);
      spriteCtx.fillStyle = theme === 'dark'
        ? 'rgba(255, 255, 255, 0.92)'
        : 'rgba(255, 255, 255, 0.85)';
      for (let i = 0; i < sparkleCount; i++) {
        const index = 2 + Math.floor(sparkleRng() * Math.max(1, sampleCount - 4));
        const point = points[Math.min(points.length - 1, index)];
        if (point.y < 1.4) continue;
        const radius = 0.45 + sparkleRng() * 0.45;
        spriteCtx.beginPath();
        spriteCtx.arc(
          clamp(point.x + (sparkleRng() - 0.5) * 5, 2, width - 2),
          Math.max(0.7, point.y - 0.65 - sparkleRng() * 0.8),
          radius,
          0,
          TWO_PI,
        );
        spriteCtx.fill();
      }
    }

    spriteCtx.restore();
    return sprite;
  };

  const ensureCapSprite = (target: CapTarget) => {
    const width = target.rect.w;
    const height = target.rect.h;
    const maxHeight = capMaxHeight(target.kind, width, variant, maxHeightScale);
    if (maxHeight <= 0.2) {
      target.sprite = null;
      target.spriteKey = '';
      return;
    }
    target.maxHeight = maxHeight;
    const key = [
      target.kind,
      Math.round(width * 2),
      Math.round(height),
      Math.round(target.radius * 2),
      Math.round(maxHeight * 10),
      theme,
      Math.round(view.dpr * 100),
      target.seed,
    ].join('|');
    if (target.spriteKey === key && target.sprite) return;
    let sprite = capSpriteCache.get(key);
    if (!sprite) {
      sprite = renderCapSprite(target);
      if (capSpriteCache.size > 140) capSpriteCache.clear();
      capSpriteCache.set(key, sprite);
    }
    target.sprite = sprite;
    target.spriteKey = key;
  };

  const refreshTargets = () => {
    const nextTargets: CapTarget[] = [];
    if (!accumulationConfig.enabled || maxHeightScale <= 0) {
      activeCaps = nextTargets;
      lastTargetRefresh = performance.now();
      targetsDirty = false;
      rectsDirty = false;
      return;
    }
    if (modalDialog) {
      const rect: Rect = { x: 0, y: 0, w: view.width, h: view.height };
      if (rect.w >= 36 && rect.h >= 16) {
        const target = buildCapTarget(modalDialog, rect);
        // A modal dialog lives in the top layer; the layer was moved inside it,
        // so drawing relative to the overlay keeps the cap on its own top edge.
        target.radius = elementRadius(modalDialog, rect);
        nextTargets.push(target);
      }
    } else {
      const elements = Array.from(document.querySelectorAll(CAP_SELECTOR));
      for (const el of elements) {
        const bounding = el.getBoundingClientRect();
        const rect: Rect = {
          x: bounding.left - view.left,
          y: bounding.top - view.top,
          w: bounding.width,
          h: bounding.height,
        };
        if (!isTargetEligible(el, rect)) continue;
        nextTargets.push(buildCapTarget(el, rect));
      }
    }
    activeCaps = nextTargets;
    for (const target of activeCaps) ensureCapSprite(target);
    lastTargetRefresh = performance.now();
    targetsDirty = false;
    rectsDirty = false;
  };

  const updateTargetRects = () => {
    if (modalDialog) {
      for (const target of activeCaps) {
        if (target.el === modalDialog) {
          target.rect.x = 0;
          target.rect.y = 0;
          target.rect.w = view.width;
          target.rect.h = view.height;
        }
      }
      rectsDirty = false;
      return;
    }
    for (const target of activeCaps) {
      if (!target.el.isConnected) {
        targetsDirty = true;
        continue;
      }
      const bounding = target.el.getBoundingClientRect();
      target.rect.x = bounding.left - view.left;
      target.rect.y = bounding.top - view.top;
      target.rect.w = bounding.width;
      target.rect.h = bounding.height;
    }
    rectsDirty = false;
  };

  const syncScene = (now: number, force = false) => {
    const dialogChanged = attachHost();
    const measurement = measureView();
    if (dialogChanged || (measurement.resized && layoutDirty) || force) {
      targetsDirty = true;
    }
    if (measurement.resized) {
      const reset = dialogChanged || !hasView;
      if (!reset) rescaleFlakes(measurement.oldWidth, measurement.oldHeight);
      resizePopulation(reset);
      targetsDirty = true;
      rectsDirty = true;
    } else if (flakes.length === 0) {
      resizePopulation(true);
    }

    const nextTheme = getTheme();
    if (nextTheme !== theme) {
      theme = nextTheme;
      capSpriteCache.clear();
      for (const target of activeCaps) {
        target.sprite = null;
        target.spriteKey = '';
      }
      targetsDirty = true;
    }

    const due = force || now - lastTargetRefresh > 700;
    if (targetsDirty || due || activeCaps.length === 0) {
      refreshTargets();
    } else if (rectsDirty) {
      updateTargetRects();
    } else if (modalDialog) {
      for (const target of activeCaps) {
        if (target.el === modalDialog) {
          target.rect.w = view.width;
          target.rect.h = view.height;
        }
      }
    }
    layoutDirty = false;
    structureDirty = false;
    lastStructureSync = now;
  };

  const canBrush = () =>
    accumulationConfig.enabled &&
    interactionConfig.brushing &&
    maxHeightScale > 0 &&
    !reduced;

  const addFragment = (
    x: number,
    y: number,
    vx: number,
    vy: number,
    r: number,
    life: number,
  ) => {
    const maxFragments = Math.max(1, Math.floor(interactionConfig.maxFragments));
    if (fragments.length < maxFragments) {
      fragments.push({
        x,
        y,
        vx,
        vy,
        r,
        life,
        maxLife: life,
        phase: Math.random() * TWO_PI,
      });
      return;
    }
    const fragment = fragments[fragmentCursor % fragments.length];
    fragmentCursor++;
    fragment.x = x;
    fragment.y = y;
    fragment.vx = vx;
    fragment.vy = vy;
    fragment.r = r;
    fragment.life = life;
    fragment.maxLife = life;
    fragment.phase = Math.random() * TWO_PI;
  };

  const spawnBrushFragments = (
    x: number,
    y: number,
    dirX: number,
    dirY: number,
    speedFactor: number,
    speed: number,
  ) => {
    const drift = Math.max(0, interactionConfig.fragmentDrift);
    const chance = clamp(0.25 + speedFactor * 0.7, 0, 1);
    if (Math.random() > chance) return;
    const count = 1 + Math.floor(speedFactor * 2.4 + Math.random() * 0.85);
    const speedNorm = clamp(speed / 1100, 0, 1);
    for (let i = 0; i < count; i++) {
      const spread = Math.random() - 0.5;
      const vx =
        dirX * speed * 0.16 * speedNorm +
        spread * (36 + speedFactor * 90) * drift;
      const vy =
        -5 -
        Math.random() * (10 + speedFactor * 30) +
        clamp(dirY * speed * 0.05, -22, 22);
      const r = 0.62 + Math.random() * 1.35 + speedFactor * 0.45;
      const life = 0.65 + Math.random() * 0.8;
      addFragment(
        x + spread * 7,
        y + Math.random() * 2.4,
        vx,
        vy,
        r,
        life,
      );
    }
  };

  const addBrushHole = (
    holes: BrushHole[],
    x: number,
    y: number,
    r: number,
    alpha: number,
    speedFactor: number,
  ) => {
    const recentStart = Math.max(0, holes.length - 10);
    for (let i = holes.length - 1; i >= recentStart; i--) {
      const existing = holes[i];
      const dx = existing.x - x;
      const dy = existing.y - y;
      const reach = Math.max(existing.r, r) * 0.4;
      if (dx * dx + dy * dy <= reach * reach) {
        existing.r = Math.max(existing.r, r);
        existing.alpha = clamp(
          Math.max(existing.alpha, alpha) +
            Math.max(0, interactionConfig.brushStrength) * 0.03 * speedFactor,
          0,
          0.98,
        );
        existing.life = 1;
        existing.x = (existing.x + x) * 0.5;
        existing.y = (existing.y + y) * 0.5;
        holesVersion++;
        return;
      }
    }
    if (holes.length >= 260) holes.shift();
    holes.push({ x, y, r, alpha, life: 1 });
    holesVersion++;
  };

  const brushSegment = (
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    speed: number,
  ) => {
    if (!canBrush() || activeCaps.length === 0) return;
    const amount = seasonAmount();
    if (amount <= 0.02) return;
    const cappedSpeed = clamp(speed, 0, 1800);
    if (cappedSpeed < 2) return;
    const speedFactor = Math.pow(clamp((cappedSpeed - 2) / 950, 0, 1), 0.65);
    if (speedFactor <= 0.001) return;
    const brushStrength = Math.max(0, interactionConfig.brushStrength);
    const baseRadius = Math.max(
      2,
      interactionConfig.brushRadius * (0.55 + speedFactor * 0.62),
    );
    const dx = toX - fromX;
    const dy = toY - fromY;
    const dist = Math.hypot(dx, dy);
    const step = Math.max(0.8, baseRadius * 0.42);
    const steps = Math.max(1, Math.min(28, Math.ceil(dist / step)));
    const dirX = dist > 0.001 ? dx / dist : 0;
    const dirY = dist > 0.001 ? dy / dist : 0;
    const holeAlpha = clamp((0.1 + 0.8 * speedFactor) * brushStrength, 0, 0.95);

    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const px = dist > 0.5 ? fromX + dx * t : toX;
      const py = dist > 0.5 ? fromY + dy * t : toY;
      for (const cap of activeCaps) {
        if (!cap.sprite || !cap.el.isConnected) continue;
        const lx = px - cap.rect.x;
        const ly = py - cap.rect.y;
        if (lx < 1 || lx > cap.rect.w - 1 || ly < -2.5) continue;
        const stripHeight = Math.min(cap.rect.h, cap.maxHeight + 4.5);
        const thickness = clamp(
          capThickness(cap.profile, clamp(lx / cap.rect.w, 0, 1)) * cap.maxHeight,
          0,
          stripHeight - 1,
        );
        const snowBottom = Math.max(0.15, thickness + 0.2) * amount;
        if (ly > snowBottom + 2.2) continue;
        const localY = clamp(ly, 0, Math.max(0.2, snowBottom));
        const r = baseRadius * (0.82 + Math.random() * 0.36);
        addBrushHole(cap.holes, lx, localY, r, holeAlpha, speedFactor);
        spawnBrushFragments(
          px,
          cap.rect.y + localY,
          dirX,
          dirY,
          speedFactor,
          cappedSpeed,
        );
      }
    }
  };

  const updateHoles = (dt: number) => {
    const regrow = Math.max(0, accumulationConfig.regrowPerSecond);
    if (regrow <= 0) return;
    const decay = regrow * dt;
    for (const cap of activeCaps) {
      if (cap.holes.length === 0) continue;
      for (let i = cap.holes.length - 1; i >= 0; i--) {
        const hole = cap.holes[i];
        hole.life -= decay;
        if (hole.life <= 0) {
          cap.holes[i] = cap.holes[cap.holes.length - 1];
          cap.holes.pop();
        }
      }
      holesVersion++;
    }
  };

  const updateFragments = (dt: number) => {
    if (fragments.length === 0) return;
    const gravity = Math.max(0, interactionConfig.fragmentGravity);
    const drift = Math.max(0, interactionConfig.fragmentDrift);
    const drag = Math.exp(-0.8 * dt);
    for (let i = fragments.length - 1; i >= 0; i--) {
      const fragment = fragments[i];
      fragment.life -= dt;
      if (
        fragment.life <= 0 ||
        fragment.y > view.height + 12 ||
        fragment.x < -24 ||
        fragment.x > view.width + 24
      ) {
        fragments[i] = fragments[fragments.length - 1];
        fragments.pop();
        continue;
      }
      fragment.vy += gravity * dt;
      fragment.vx *= drag;
      fragment.x +=
        (fragment.vx + Math.sin(fragment.life * 6 + fragment.phase) * 8 * drift) * dt;
      fragment.y += fragment.vy * dt;
    }
  };

  const updateFlakes = (now: number, dt: number) => {
    const time = now / 1000;
    const width = view.width;
    const height = view.height;
    const wind =
      (Math.sin(time * 0.21) * 6 + Math.sin(time * 0.09 + 1.4) * 3.5) *
      Math.max(0, particleConfig.windStrength);
    const pointerRadius = pointerInfluenceRadius();
    const pointerRadiusSq = pointerRadius * pointerRadius;
    const pointerActive =
      pointer.strength > 0.01 && interactionConfig.airborneWind;
    const forceBase =
      (variant === 'popup' ? 310 : 390) *
      Math.max(0, interactionConfig.scatterStrength);
    const damping = Math.exp(-Math.max(0.05, interactionConfig.damping) * dt);

    const targetStrength = pointer.active ? 1 : 0;
    pointer.strength += (targetStrength - pointer.strength) * (1 - Math.exp(-6.5 * dt));
    if (pointer.strength < 0.002 && !pointer.active) pointer.strength = 0;

    if (now - pointer.lastMoveAt > 50) {
      const velocityDecay = Math.exp(-6.5 * dt);
      pointer.vx *= velocityDecay;
      pointer.vy *= velocityDecay;
      if (Math.abs(pointer.vx) < 0.5) pointer.vx = 0;
      if (Math.abs(pointer.vy) < 0.5) pointer.vy = 0;
    }
    const pointerSpeed = Math.hypot(pointer.vx, pointer.vy);
    const speedNorm = clamp(pointerSpeed / 1100, 0, 1);
    const wakeX = pointerSpeed > 0.01 ? pointer.vx / pointerSpeed : 0;
    const wakeY = pointerSpeed > 0.01 ? pointer.vy / pointerSpeed : 0;
    const wakeBase =
      470 * speedNorm * Math.max(0, interactionConfig.windStrength);

    for (const flake of flakes) {
      const sway = Math.sin(time * flake.driftFreq + flake.phase) * flake.driftAmp +
        wind * (0.35 + flake.z * 0.65);

      if (pointerActive) {
        const dx = flake.x - pointer.x;
        const dy = flake.y - pointer.y;
        const distSq = dx * dx + dy * dy;
        if (distSq > 0.01 && distSq < pointerRadiusSq) {
          const dist = Math.sqrt(distSq);
          const falloff = 1 - dist / pointerRadius;
          const depth = 0.5 + flake.z * 0.8;
          const radial = forceBase * falloff * falloff * depth * pointer.strength;
          const wake = wakeBase * falloff * (0.35 + flake.z * 0.65) * pointer.strength;
          const ax = (dx / dist) * radial + wakeX * wake;
          const ay = (dy / dist) * radial + wakeY * wake * 0.65;
          flake.pushX += ax * dt;
          flake.pushY += ay * dt;
        }
      }

      flake.pushX *= damping;
      flake.pushY *= damping;
      const maxPush = 230;
      const pushSpeed = Math.hypot(flake.pushX, flake.pushY);
      if (pushSpeed > maxPush) {
        const scale = maxPush / pushSpeed;
        flake.pushX *= scale;
        flake.pushY *= scale;
      }
      flake.x += (sway + flake.pushX) * dt;
      flake.y += (flake.fall + flake.pushY) * dt;

      const edgePad = flake.r + 4;
      if (flake.y > height + edgePad + 4) {
        flake.y = -edgePad - Math.random() * Math.max(height * 0.08, 18);
        flake.x = Math.random() * Math.max(width, 1);
        flake.pushX = 0;
        flake.pushY = 0;
      } else if (flake.y < -edgePad - 18) {
        flake.y = -edgePad - 18;
        if (flake.pushY < 0) flake.pushY = 0;
      }

      if (flake.x < -edgePad) {
        flake.x = width + edgePad;
        flake.pushX = 0;
      } else if (flake.x > width + edgePad) {
        flake.x = -edgePad;
        flake.pushX = 0;
      }
    }
  };

  /** Draw brushed-away holes in the overlay's local CSS coordinate space. */
  const drawCapHoles = (
    targetCtx: CanvasRenderingContext2D,
    cap: CapTarget,
  ) => {
    if (cap.holes.length === 0) return;
    targetCtx.save();
    targetCtx.globalCompositeOperation = 'destination-out';
    for (const hole of cap.holes) {
      const life = clamp(hole.life, 0, 1);
      if (life <= 0.001) continue;
      const radius = hole.r * (0.68 + 0.32 * life);
      if (radius < 0.2) continue;
      const alpha = clamp(hole.alpha * Math.pow(life, 0.8), 0, 1);
      if (alpha <= 0.002) continue;
      const cx = hole.x;
      const cy = hole.y;
      const gradient = targetCtx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      gradient.addColorStop(0, `rgba(0,0,0,${alpha})`);
      gradient.addColorStop(0.58, `rgba(0,0,0,${alpha * 0.68})`);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      targetCtx.fillStyle = gradient;
      targetCtx.beginPath();
      targetCtx.arc(cx, cy, radius, 0, TWO_PI);
      targetCtx.fill();
    }
    targetCtx.restore();
  };

  interface CapOverlayState {
    canvas: HTMLCanvasElement;
    key: string;
    savedPosition: string | null;
  }

  const capOverlays = new Map<Element, CapOverlayState>();

  const removeCapOverlay = (el: Element) => {
    const state = capOverlays.get(el);
    if (!state) return;
    state.canvas.remove();
    if (state.savedPosition !== null && el instanceof HTMLElement) {
      el.style.position = state.savedPosition;
    }
    capOverlays.delete(el);
  };

  const syncDomCap = (cap: CapTarget, amount: number) => {
    if (!cap.sprite || !(cap.el instanceof HTMLElement)) {
      removeCapOverlay(cap.el);
      return;
    }
    const el = cap.el;
    const stripHeight = Math.min(cap.rect.h, cap.maxHeight + 4.5);
    const destHeight = stripHeight * amount;
    if (destHeight <= 0.2) {
      removeCapOverlay(el);
      return;
    }
    let state = capOverlays.get(el);
    if (state && !state.canvas.isConnected) {
      removeCapOverlay(el);
      state = undefined;
    }
    if (!state) {
      const staticPosition = window.getComputedStyle(el).position === 'static';
      const savedPosition = staticPosition ? el.style.position : null;
      if (staticPosition) el.style.position = 'relative';
      const canvasOverlay = document.createElement('canvas');
      canvasOverlay.className = 'winter-snow-cap';
      canvasOverlay.setAttribute('aria-hidden', 'true');
      canvasOverlay.style.position = 'absolute';
      canvasOverlay.style.top = '0';
      canvasOverlay.style.left = '0';
      canvasOverlay.style.width = '100%';
      canvasOverlay.style.pointerEvents = 'none';
      canvasOverlay.style.zIndex = '2';
      canvasOverlay.style.display = 'block';
      canvasOverlay.style.borderTopLeftRadius = 'inherit';
      canvasOverlay.style.borderTopRightRadius = 'inherit';
      el.appendChild(canvasOverlay);
      state = { canvas: canvasOverlay, key: '', savedPosition };
      capOverlays.set(el, state);
    }
    const overlay = state.canvas;
    const nextHeight = `${destHeight.toFixed(1)}px`;
    if (overlay.style.height !== nextHeight) {
      overlay.style.height = nextHeight;
    }
    const dpr = view.dpr;
    const cssWidth = Math.max(1, cap.rect.w);
    const pixelWidth = Math.max(1, Math.round(cap.rect.w * dpr));
    const pixelHeight = Math.max(1, Math.round(destHeight * dpr));
    const key = `${cap.spriteKey}|${pixelWidth}|${pixelHeight}|${holesVersion}`;
    if (state.key === key && overlay.width === pixelWidth && overlay.height === pixelHeight) {
      return;
    }
    if (overlay.width !== pixelWidth) overlay.width = pixelWidth;
    if (overlay.height !== pixelHeight) overlay.height = pixelHeight;
    const octx = overlay.getContext('2d');
    if (octx) {
      octx.setTransform(1, 0, 0, 1, 0, 0);
      octx.clearRect(0, 0, pixelWidth, pixelHeight);
      // Crop the cached strip sprite to the currently accumulated height instead
      // of squashing the whole strip into a shorter canvas.
      const sourceHeight = Math.min(
        cap.sprite.height,
        Math.max(1, Math.ceil((destHeight / Math.max(0.1, stripHeight)) * cap.sprite.height)),
      );
      octx.drawImage(
        cap.sprite,
        0,
        0,
        cap.sprite.width,
        sourceHeight,
        0,
        0,
        pixelWidth,
        pixelHeight,
      );
      octx.setTransform(
        pixelWidth / cssWidth,
        0,
        0,
        pixelHeight / Math.max(0.1, destHeight),
        0,
        0,
      );
      drawCapHoles(octx, cap);
    }
    state.key = key;
  };

  const draw = (now: number) => {
    const time = now / 1000;
    const { width, height } = view;
    ctx.clearRect(0, 0, width, height);
    if (reducedMotionHidden()) return;

    if (!modalDialog) {
      const topScrollY = variant !== 'popup' ? (window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0) : 0;
      if (topScrollY < 200) {
        ctx.save();
        if (topScrollY) ctx.translate(0, -topScrollY);
        drawFestivalTopGarland(
          ctx,
          event.festival ?? 'christmas',
          width,
          height,
          reduced ? 0 : time,
          variant,
        );
        ctx.restore();
      }
    }

    if (accumulationConfig.enabled) {
      const amount = seasonAmount();
      const activeSet = new Set<Element>();
      for (const cap of activeCaps) {
        activeSet.add(cap.el);
        syncDomCap(cap, amount);
      }
      for (const el of Array.from(capOverlays.keys())) {
        if (!activeSet.has(el) || !el.isConnected) {
          removeCapOverlay(el);
        }
      }
    }

    const sprite = flakeSprites[theme];
    if (flakes.length > 0) {
      ctx.globalAlpha = 1;
      for (const flake of flakes) {
        if (
          flake.x < -flake.r - 6 ||
          flake.x > width + flake.r + 6 ||
          flake.y < -flake.r - 10 ||
          flake.y > height + flake.r + 6
        ) {
          continue;
        }
        const shimmer = reduced
          ? 1
          : 0.9 + 0.1 * Math.sin(time * flake.twinkleSpeed + flake.twinklePhase);
        ctx.globalAlpha = clamp(flake.alpha * shimmer, 0, 1);
        const size = flake.r * 2;
        ctx.drawImage(sprite, flake.x - flake.r, flake.y - flake.r, size, size);
      }
      ctx.globalAlpha = 1;
    }

    if (fragments.length > 0) {
      for (const fragment of fragments) {
        const fade = smoothstep(
          fragment.life / Math.max(0.05, Math.min(0.55, fragment.maxLife)),
        );
        if (fade <= 0.002) continue;
        const size = fragment.r * 2.4;
        ctx.globalAlpha = clamp(fade * 0.92, 0, 1);
        ctx.drawImage(sprite, fragment.x - size / 2, fragment.y - size / 2, size, size);
        ctx.fillStyle =
          theme === 'dark'
            ? 'rgba(255,255,255,0.92)'
            : 'rgba(152,206,245,0.9)';
        ctx.beginPath();
        ctx.arc(fragment.x, fragment.y, Math.max(0.45, fragment.r * 0.52), 0, TWO_PI);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  };

  const tick = (now: number) => {
    if (stopped || reduced || document.hidden) {
      running = false;
      frameId = 0;
      return;
    }
    const dt = lastFrameTime > 0 ? clamp((now - lastFrameTime) / 1000, 0, 0.05) : 0.016;
    lastFrameTime = now;
    elapsedSeconds += dt;

    if (modalDialog) {
      // While a native modal dialog is open the overlay lives inside it, so keep
      // it pinned to the dialog's visible box as the dialog itself scrolls.
      syncScene(now);
    } else if (structureDirty || layoutDirty || now - lastStructureSync > 280) {
      syncScene(now);
    } else if (targetsDirty) {
      if (now - lastTargetRefresh > 120) refreshTargets();
      else if (rectsDirty) updateTargetRects();
    } else if (rectsDirty) {
      updateTargetRects();
    }

    if (theme !== getTheme()) {
      syncScene(now, true);
    }

    updateFlakes(now, dt);
    updateHoles(dt);
    updateFragments(dt);
    draw(now);

    frameId = requestAnimationFrame(tick);
  };

  const startLive = () => {
    if (running || stopped || reduced || document.hidden) return;
    running = true;
    lastFrameTime = 0;
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(tick);
  };

  const stopLive = () => {
    running = false;
    if (frameId) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
  };

  const renderStatic = (now: number) => {
    staticFrameId = 0;
    if (stopped || !reduced || document.hidden || reducedMotionHidden()) return;
    syncScene(now, true);
    draw(now);
  };

  const requestStaticRender = () => {
    if (
      stopped ||
      !reduced ||
      document.hidden ||
      reducedMotionHidden() ||
      staticFrameId
    ) {
      return;
    }
    staticFrameId = requestAnimationFrame(renderStatic);
  };

  const onResize = () => {
    layoutDirty = true;
    structureDirty = true;
    rectsDirty = true;
    targetsDirty = true;
    resetPointerSegment();
    if (reduced) requestStaticRender();
  };

  const onScroll = () => {
    rectsDirty = true;
    resetPointerSegment();
    if (reduced) {
      requestStaticRender();
    } else if (running) {
      updateTargetRects();
      draw(performance.now());
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch' || reduced) return;
    const x = event.clientX - view.left;
    const y = event.clientY - view.top;
    if (x < -4 || y < -4 || x > view.width + 4 || y > view.height + 4) {
      setPointerInactive();
      return;
    }
    const now = performance.now();
    const dt =
      pointer.lastMoveAt > 0
        ? clamp((now - pointer.lastMoveAt) / 1000, 1 / 240, 0.12)
        : 1 / 60;
    if (pointer.hasPrev) {
      const dx = x - pointer.prevX;
      const dy = y - pointer.prevY;
      const distance = Math.hypot(dx, dy);
      const instantVx = dx / dt;
      const instantVy = dy / dt;
      const instantSpeed = Math.hypot(instantVx, instantVy);
      const maxSpeed = 1800;
      const speedScale = instantSpeed > maxSpeed ? maxSpeed / instantSpeed : 1;
      const targetVx = instantVx * speedScale;
      const targetVy = instantVy * speedScale;
      const smoothing = pointer.active ? 0.45 : 1;
      pointer.vx += (targetVx - pointer.vx) * smoothing;
      pointer.vy += (targetVy - pointer.vy) * smoothing;
      if (distance > 0.35 && canBrush()) {
        brushSegment(pointer.prevX, pointer.prevY, x, y, instantSpeed);
      }
    }
    pointer.prevX = x;
    pointer.prevY = y;
    pointer.hasPrev = true;
    pointer.lastMoveAt = now;
    pointer.x = x;
    pointer.y = y;
    pointer.active = true;
  };

  const onPointerOut = (event: PointerEvent) => {
    if (!event.relatedTarget) setPointerInactive();
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      stopLive();
      if (staticFrameId) {
        cancelAnimationFrame(staticFrameId);
        staticFrameId = 0;
      }
      resetPointerSegment();
    } else if (reduced) {
      if (reducedMotionHidden()) {
        ctx.clearRect(0, 0, view.width, view.height);
      } else {
        requestStaticRender();
      }
    } else {
      startLive();
    }
  };

  const onMotionChange = (event: MediaQueryListEvent) => {
    if (!accessibilityConfig.respectsReducedMotion) {
      reduced = false;
      return;
    }
    reduced = event.matches;
    if (reduced) {
      stopLive();
      pointer.active = false;
      pointer.strength = 0;
      resetPointerSegment();
      fragments.length = 0;
      resizePopulation(false);
      if (reducedMotionHidden()) {
        ctx.clearRect(0, 0, view.width, view.height);
      } else {
        requestStaticRender();
      }
    } else {
      if (staticFrameId) {
        cancelAnimationFrame(staticFrameId);
        staticFrameId = 0;
      }
      resizePopulation(false);
      startLive();
    }
  };

  const isCapOverlayNode = (node: Node): boolean =>
    node instanceof HTMLElement && node.classList.contains('winter-snow-cap');

  const mutationObserver = new MutationObserver(records => {
    let relevant = false;
    for (const record of records) {
      if (record.target === host || host.contains(record.target)) continue;
      // Local snow-cap overlays and their style/canvas attribute updates are
      // owned by this engine; never treat them as layout changes.
      if (isCapOverlayNode(record.target)) continue;
      if (
        record.target instanceof Element &&
        record.target.closest('.winter-snow-cap')
      ) {
        continue;
      }
      if (
        Array.from(record.addedNodes).includes(host) ||
        Array.from(record.removedNodes).includes(host)
      ) {
        continue;
      }
      if (record.type === 'childList') {
        const nodes = [
          ...Array.from(record.addedNodes),
          ...Array.from(record.removedNodes),
        ];
        if (nodes.length > 0 && nodes.every((node) => isCapOverlayNode(node) || node === host)) {
          continue;
        }
      }
      relevant = true;
      break;
    }
    if (!relevant) return;
    targetsDirty = true;
    structureDirty = true;
    rectsDirty = true;
    if (reduced) requestStaticRender();
  });

  const attachListeners = () => {
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('blur', setPointerInactive);
    document.addEventListener('pointerout', onPointerOut, true);
    document.addEventListener('scroll', onScroll, true);
    document.addEventListener('visibilitychange', onVisibilityChange);
    document.body.addEventListener('transitionend', onScroll, true);
    document.body.addEventListener('animationend', onScroll, true);
    if (motionQuery) {
      if (typeof motionQuery.addEventListener === 'function') {
        motionQuery.addEventListener('change', onMotionChange);
      } else if (typeof (motionQuery as unknown as { addListener?: (cb: (e: MediaQueryListEvent) => void) => void }).addListener === 'function') {
        (motionQuery as unknown as { addListener: (cb: (e: MediaQueryListEvent) => void) => void }).addListener(onMotionChange);
      }
    }
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['open', 'class', 'style', 'hidden', 'data-open'],
    });
  };

  const initialize = () => {
    attachHost();
    syncScene(performance.now(), true);
    attachListeners();
    if (reduced) {
      if (reducedMotionHidden()) {
        ctx.clearRect(0, 0, view.width, view.height);
      } else {
        requestStaticRender();
      }
    } else {
      startLive();
    }
  };

  initialize();

  return () => {
    if (disposed) return;
    disposed = true;
    stopped = true;
    stopLive();
    if (staticFrameId) {
      cancelAnimationFrame(staticFrameId);
      staticFrameId = 0;
    }
    for (const el of Array.from(capOverlays.keys())) {
      removeCapOverlay(el);
    }
    capOverlays.clear();
    fragments = [];
    activeCaps = [];
    flakes = [];
    mutationObserver.disconnect();
    window.removeEventListener('resize', onResize);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('blur', setPointerInactive);
    document.removeEventListener('pointerout', onPointerOut, true);
    document.removeEventListener('scroll', onScroll, true);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    document.body.removeEventListener('transitionend', onScroll, true);
    document.body.removeEventListener('animationend', onScroll, true);
    if (motionQuery) {
      if (typeof motionQuery.removeEventListener === 'function') {
        motionQuery.removeEventListener('change', onMotionChange);
      } else if (typeof (motionQuery as unknown as { removeListener?: (cb: (e: MediaQueryListEvent) => void) => void }).removeListener === 'function') {
        (motionQuery as unknown as { removeListener: (cb: (e: MediaQueryListEvent) => void) => void }).removeListener(onMotionChange);
      }
    }
    host.remove();
  };
}
