import type { WinterVariant } from './config';
import { drawFestivalTopGarland } from './seasonal/top-garland';
import type { SeasonalEvent } from './seasonal/types';
import {
  getMidnightCelebrationTime,
  getNewYearTargetYear,
  shouldTriggerMidnightCelebration,
} from './seasonal/engine';
import {
  clamp,
  EFFECT_HEADING_SELECTOR,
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
type FireworkZone = 'left' | 'right' | 'center';
type RGB = readonly [number, number, number];

interface BrushHole {
  /** CSS pixels relative to the target's top-left corner. */
  x: number;
  y: number;
  r: number;
  alpha: number;
  /** 1 = freshly brushed, 0 = fully regrown confetti. */
  life: number;
}

interface ConfettiCapProfile {
  edgeLeft: number;
  edgeRight: number;
  base: number;
  noisePhase: number;
}

interface ConfettiCapState {
  seed: number;
  profile: ConfettiCapProfile;
  holes: BrushHole[];
}

interface ConfettiTarget {
  el: Element;
  seed: number;
  profile: ConfettiCapProfile;
  holes: BrushHole[];
  kind: CapKind;
  rect: Rect;
  radius: number;
  maxHeight: number;
  sprite: HTMLCanvasElement | null;
  spriteKey: string;
  capOverlay: HTMLDivElement | null;
  capOverlayWidth: number;
  capOverlayHeight: number;
}

interface ConfettiPiece {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  color: number;
  shape: number;
  fall: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  rotation: number;
  spin: number;
  flipPhase: number;
  flipSpeed: number;
  alpha: number;
  pushX: number;
  pushY: number;
  life: number;
  maxLife: number;
  bonus: boolean;
}

interface ConfettiFragment {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rotation: number;
  spin: number;
  color: number;
  shape: number;
  life: number;
  maxLife: number;
  phase: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  life: number;
  maxLife: number;
  phase: number;
  gravity: number;
}

interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  life: number;
  maxLife: number;
  phase: number;
  gravity: number;
  drag: number;
  trail: number;
}

interface FireworkRing {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  maxRadius: number;
  color: number;
}

interface HeadingSparkDef {
  side: 'left' | 'right' | 'above';
  offset: number;
  size: number;
  color: number;
  phase: number;
  speed: number;
}

interface HeadingState {
  seed: number;
  sparks: HeadingSparkDef[];
}

interface HeadingTarget {
  el: Element;
  rect: Rect;
  state: HeadingState;
}

interface YearMarkAnchor {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface AmbientSparkle {
  /** Normalized viewport position so clusters scale with every surface. */
  nx: number;
  ny: number;
  size: number;
  color: number;
  phase: number;
  speed: number;
  drift: number;
  alpha: number;
}

const PALETTE: Record<Theme, readonly RGB[]> = {
  light: [
    [196, 143, 37],
    [224, 178, 76],
    [166, 117, 28],
    [154, 169, 189],
    [120, 145, 176],
    [92, 168, 224],
  ],
  dark: [
    [246, 210, 124],
    [255, 232, 176],
    [227, 181, 86],
    [226, 236, 248],
    [189, 210, 235],
    [152, 216, 255],
  ],
};

/** Warm festive firework palette: gold, champagne, amber, silver, ice blue, violet, coral. */
const FIREWORK_PALETTE: Record<Theme, readonly RGB[]> = {
  light: [
    [196, 143, 37],
    [214, 164, 72],
    [224, 146, 64],
    [154, 169, 189],
    [86, 158, 224],
    [139, 113, 196],
    [214, 122, 124],
  ],
  dark: [
    [246, 210, 124],
    [255, 232, 176],
    [255, 196, 126],
    [226, 236, 248],
    [152, 216, 255],
    [195, 170, 255],
    [255, 170, 150],
  ],
};

const rgba = (rgb: RGB, alpha: number) =>
  `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;

function pickColor(rng: () => number, preferGold = false): number {
  const roll = rng();
  if (preferGold) {
    if (roll < 0.7) return Math.floor(rng() * 3);
    if (roll < 0.9) return 3 + Math.floor(rng() * 2);
    return 5;
  }
  if (roll < 0.52) return Math.floor(rng() * 3);
  if (roll < 0.82) return 3 + Math.floor(rng() * 2);
  return 5;
}

function pickFireworkColor(rng: () => number): number {
  const roll = rng();
  if (roll < 0.42) return Math.floor(rng() * 3);
  if (roll < 0.66) return 3;
  if (roll < 0.86) return 4;
  if (roll < 0.94) return 5;
  return 6;
}

function createConfettiCapProfile(seed: number): ConfettiCapProfile {
  const rng = mulberry32(seed * 1664525 + 1013904223);
  return {
    edgeLeft: 0.018 + rng() * 0.045,
    edgeRight: 0.018 + rng() * 0.045,
    base: 0.42 + rng() * 0.4,
    noisePhase: rng() * TWO_PI,
  };
}

function confettiCapDepth(profile: ConfettiCapProfile, t: number): number {
  if (t <= profile.edgeLeft || t >= 1 - profile.edgeRight) return 0;
  const ramp = 0.06;
  const envelope = Math.min(
    smoothstep((t - profile.edgeLeft) / ramp),
    smoothstep((1 - profile.edgeRight - t) / ramp),
  );
  const waves =
    profile.base +
    0.22 * Math.sin(t * 17 + profile.noisePhase) +
    0.13 * Math.sin(t * 41 + profile.noisePhase * 1.7) +
    0.07 * Math.sin(t * 73 + profile.noisePhase * 0.6);
  const valley = Math.max(
    0,
    Math.sin(t * 9.5 + profile.noisePhase * 1.2) * Math.sin(t * 5.7 + profile.noisePhase),
  );
  const depth = clamp(waves * (1 - valley * 0.3), 0.24, 1.08);
  return depth * envelope;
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
  if (kind === 'button') base = clamp(width * 0.012, 2.0, 3.0);
  else if (kind === 'dialog') base = clamp(width * 0.009, 2.8, 4.8);
  else if (kind === 'site') base = clamp(width * 0.018, 2.2, 3.7);
  else base = clamp(width * 0.016, 2.4, 4.6);
  return Math.max(0, base * compactFactor * maxHeightScale);
}

function drawFleckShape(
  ctx: CanvasRenderingContext2D,
  shape: number,
  w: number,
  h: number,
) {
  if (shape === 0) {
    ctx.fillRect(-w / 2, -h / 2, w, h);
    return;
  }
  if (shape === 1) {
    ctx.beginPath();
    ctx.moveTo(0, -h * 1.25);
    ctx.lineTo(w * 0.72, 0);
    ctx.lineTo(0, h * 1.25);
    ctx.lineTo(-w * 0.72, 0);
    ctx.closePath();
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.55, Math.min(w, h) * 0.72), 0, TWO_PI);
  ctx.fill();
}

function traceTopEdge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  radius: number,
) {
  const r = clamp(radius, 0, Math.min(w / 2, 16));
  const side = Math.min(11, r);
  ctx.beginPath();
  ctx.moveTo(x, y + side);
  if (r > 0.5) ctx.quadraticCurveTo(x, y, x + r, y);
  else ctx.lineTo(x, y);
  ctx.lineTo(x + w - r, y);
  if (r > 0.5) ctx.quadraticCurveTo(x + w, y, x + w, y + side);
  else ctx.lineTo(x + w, y);
}

export interface NewYearSceneOptions {
  variant: WinterVariant;
  event: SeasonalEvent;
}

type Dispose = () => void;

/** Shared across scenes in this document so a celebration never replays. */
const celebratedMidnightKeys = new Set<string>();

export function createNewYearScene(
  host: HTMLDivElement,
  canvas: HTMLCanvasElement,
  options: NewYearSceneOptions,
): Dispose {
  const { variant, event } = options;
  const particleConfig = event.particles;
  const interactionConfig = event.interaction;
  const accumulationConfig = event.accumulation;
  const accessibilityConfig = event.accessibility;
  const celebrationConfig = event.midnightCelebration;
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
  const mountedAt = new Date();

  let theme: Theme = document.body.classList.contains('dark') ? 'dark' : 'light';
  let modalDialog: HTMLDialogElement | null = null;
  let view: ViewState = { left: 0, top: 0, width: 0, height: 0, dpr: 1 };
  let hasView = false;

  let confetti: ConfettiPiece[] = [];
  const fragments: ConfettiFragment[] = [];
  let fragmentCursor = 0;
  const sparks: Spark[] = [];
  let sparkCursor = 0;
  const fireworkParticles: FireworkParticle[] = [];
  let fireworkCursor = 0;
  const rings: FireworkRing[] = [];
  let activeCaps: ConfettiTarget[] = [];
  let activeHeadings: HeadingTarget[] = [];
  let yearMarkAnchor: YearMarkAnchor | null = null;
  const capSpriteCache = new Map<string, HTMLCanvasElement>();
  const capStateMap = new WeakMap<Element, ConfettiCapState>();
  const capOverlayMap = new WeakMap<Element, HTMLDivElement>();
  const headingStateMap = new WeakMap<Element, HeadingState>();
  let seedCounter = 1;
  const ambientSparkles: AmbientSparkle[] = (() => {
    const rng = mulberry32(variant === 'popup' ? 0x51f15e : 0x2027);
    const list: AmbientSparkle[] = [];
    const addCluster = (
      count: number,
      xMin: number,
      xMax: number,
      yMin: number,
      yMax: number,
      colors: number[],
      sizeMin: number,
      sizeMax: number,
    ) => {
      for (let i = 0; i < count; i++) {
        const roll = rng();
        list.push({
          nx: xMin + rng() * (xMax - xMin),
          ny: yMin + rng() * (yMax - yMin),
          size: sizeMin + rng() * (sizeMax - sizeMin),
          color: colors[Math.floor(roll * colors.length) % colors.length],
          phase: rng() * TWO_PI,
          speed: 0.36 + rng() * 0.42,
          drift: 1.4 + rng() * 2.6,
          alpha: 0.55 + rng() * 0.3,
        });
      }
    };
    // Top-left: small golden sparkles. Top-right: gold/champagne with a few
    // cool accents. Upper-center: a couple of quiet celebratory glints.
    addCluster(variant === 'popup' ? 4 : 6, 0.025, 0.27, 0.025, 0.26, [0, 0, 1, 2], 0.85, 1.55);
    addCluster(variant === 'popup' ? 2 : 4, 0.73, 0.975, 0.03, 0.24, [0, 1, 3, 4], 0.8, 1.4);
    addCluster(variant === 'popup' ? 1 : 2, 0.42, 0.58, 0.015, 0.07, [0, 1, 4], 0.75, 1.25);
    return list;
  })();
  const maxHeightScale = Math.max(0, accumulationConfig.maxHeightScale);
  const reducedMotionHidden = () =>
    reduced && accessibilityConfig.reducedMotionMode === 'none';

  let celebrationTimer: number | null = null;
  let celebrationActive = false;
  let nextCelebrationFireworkAt = 0;
  let nextAutoFireworkAt = 4;
  let greetingEl: HTMLDivElement | null = null;
  const celebrationTimers: number[] = [];
  let lastClickBurstAt = -Infinity;
  let lastTouchTriggerAt = -Infinity;
  let lastSparkEmitAt = -Infinity;
  let sparkCarry = 0;
  let sparkTokens = 4;
  let lastSparkTokenAt = 0;
  let lastAutoZone: FireworkZone = 'center';
  let contentRects: Rect[] = [];
  let layoutRects: Rect[] = [];
  let contentRectsAt = -Infinity;
  let contentRectsDirty = true;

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

  const pointerInteractionEnabled = () => !reduced;

  const pointerInfluenceRadius = () => {
    const base =
      variant === 'popup'
        ? clamp(Math.min(view.width, view.height) * 0.28, 64, 96)
        : clamp(Math.min(view.width, view.height) * 0.16, 88, 132);
    return Math.max(8, base * Math.max(0, interactionConfig.pointerRadiusScale));
  };

  const baseConfettiCount = () => {
    if (view.width <= 0 || view.height <= 0) return 0;
    const area = view.width * view.height;
    const budget = particleConfig.budgets[variant] ?? particleConfig.budgets.page;
    const base = clamp(
      Math.round(
        (area / Math.max(400, budget.areaPerParticle)) *
          Math.max(0, particleConfig.densityScale),
      ),
      Math.max(0, budget.min),
      Math.max(0, budget.max),
    );
    if (reduced) return Math.min(Math.max(8, Math.ceil(base * 0.6)), Math.max(0, budget.max));
    return base;
  };

  const bonusConfettiCount = () => {
    if (!celebrationActive || reduced || !celebrationConfig) return 0;
    return Math.max(
      0,
      Math.floor(celebrationConfig.bonusConfetti[variant] ?? celebrationConfig.bonusConfetti.page),
    );
  };

  const desiredConfettiCount = () => baseConfettiCount() + bonusConfettiCount();

  const resetConfetti = (
    piece: ConfettiPiece,
    anywhere: boolean,
    bonus = false,
  ) => {
    const depthBias = Math.pow(Math.random(), 1.4);
    const z = depthBias;
    const sizeScale = (variant === 'popup' ? 0.88 : 1) * Math.max(0.1, particleConfig.sizeScale);
    const w = (3.2 + z * 3.5 + Math.random() * 1.2) * sizeScale;
    const h = (1.35 + z * 1.0 + Math.random() * 0.55) * sizeScale;
    const pad = Math.max(w, h) + 4;
    const x = Math.random() * Math.max(view.width, 1);
    const y = anywhere
      ? Math.random() * Math.max(view.height, 1)
      : -pad - Math.random() * Math.max(view.height * 0.18, 28);
    const rng = mulberry32((seedCounter++ * 2654435761) ^ Math.floor(Math.random() * 0x7fffffff));
    piece.x = x;
    piece.y = y;
    piece.z = z;
    piece.w = w;
    piece.h = h;
    piece.color = pickColor(rng);
    const shapeRoll = rng();
    piece.shape = shapeRoll < 0.58 ? 0 : shapeRoll < 0.8 ? 1 : 2;
    piece.fall =
      (26 + z * 46 + Math.random() * 16) *
      (variant === 'popup' ? 0.92 : 1) *
      Math.max(0.1, particleConfig.speedScale);
    piece.driftAmp = (8 + z * 18 + Math.random() * 8) * Math.max(0, particleConfig.driftScale);
    piece.driftFreq = 0.45 + Math.random() * 0.9;
    piece.phase = Math.random() * TWO_PI;
    piece.rotation = Math.random() * TWO_PI;
    piece.spin = (Math.random() - 0.5) * (3 + Math.random() * 5.5);
    piece.flipPhase = Math.random() * TWO_PI;
    piece.flipSpeed = 2 + Math.random() * 4.5;
    piece.alpha = clamp(
      (0.55 + z * 0.34 + Math.random() * 0.12) * Math.max(0, particleConfig.opacityScale),
      0.12,
      0.98,
    );
    piece.pushX = 0;
    piece.pushY = 0;
    piece.maxLife = 7 + Math.random() * 7;
    piece.life = piece.maxLife;
    piece.bonus = bonus;
  };

  const createConfetti = (anywhere: boolean, bonus: boolean): ConfettiPiece => {
    const piece: ConfettiPiece = {
      x: 0,
      y: 0,
      z: 0,
      w: 4,
      h: 2,
      color: 0,
      shape: 0,
      fall: 40,
      driftAmp: 10,
      driftFreq: 0.6,
      phase: 0,
      rotation: 0,
      spin: 0,
      flipPhase: 0,
      flipSpeed: 2,
      alpha: 0.8,
      pushX: 0,
      pushY: 0,
      life: 8,
      maxLife: 8,
      bonus,
    };
    resetConfetti(piece, anywhere, bonus);
    return piece;
  };

  const resizePopulation = (reset: boolean, burstBonus = false) => {
    const target = desiredConfettiCount();
    if (target <= 0) {
      confetti = [];
      return;
    }
    if (reset || confetti.length === 0) {
      confetti = Array.from({ length: target }, (_, index) =>
        createConfetti(true, celebrationActive && index >= baseConfettiCount()),
      );
      return;
    }
    if (confetti.length > target) {
      confetti.length = target;
    } else if (confetti.length < target) {
      const base = baseConfettiCount();
      for (let i = confetti.length; i < target; i++) {
        const isBonus = celebrationActive && i >= base;
        confetti.push(createConfetti(burstBonus && isBonus, isBonus));
      }
    }
  };

  const rescaleConfetti = (oldWidth: number, oldHeight: number) => {
    if (oldWidth <= 0 || oldHeight <= 0) return;
    const sx = view.width / oldWidth;
    const sy = view.height / oldHeight;
    for (const piece of confetti) {
      piece.x *= sx;
      piece.y *= sy;
    }
  };

  const capSeedFor = (el: Element) => {
    let state = capStateMap.get(el);
    if (!state) {
      const seed = seedCounter++;
      state = { seed, profile: createConfettiCapProfile(seed), holes: [] };
      capStateMap.set(el, state);
    }
    return state;
  };

  const headingStateFor = (el: Element): HeadingState => {
    let state = headingStateMap.get(el);
    if (!state) {
      const seed = seedCounter++;
      const rng = mulberry32(seed * 2246822519 + 3266489917);
      const count = 2 + Math.floor(rng() * 2);
      const sparks: HeadingSparkDef[] = [];
      for (let i = 0; i < count; i++) {
        const sideRoll = rng();
        sparks.push({
          side: i === 0 ? 'left' : i === 1 ? 'right' : sideRoll < 0.5 ? 'above' : 'right',
          offset: rng(),
          size: 1.25 + rng() * 1.65,
          color: pickColor(rng, true),
          phase: rng() * TWO_PI,
          speed: 0.8 + rng() * 1.3,
        });
      }
      state = { seed, sparks };
      headingStateMap.set(el, state);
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
    for (const fraction of [0.2, 0.5, 0.8]) {
      const clientX = rect.x + view.left + rect.w * fraction;
      if (clientX < 0 || clientX >= window.innerWidth) continue;
      const hit = document.elementFromPoint(clientX, clientTop);
      if (hit && hit !== el && !el.contains(hit)) return true;
    }
    return false;
  };

  const isTargetEligible = (el: Element, rect: Rect): boolean => {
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

  const buildCapTarget = (el: Element, rect: Rect): ConfettiTarget => {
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
      capOverlay: capOverlayMap.get(el) ?? null,
      capOverlayWidth: 0,
      capOverlayHeight: -1,
    };
  };

  const renderCapSprite = (target: ConfettiTarget): HTMLCanvasElement => {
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
    roundedRectPath(
      spriteCtx,
      0,
      0,
      width,
      Math.max(height, stripHeight),
      target.radius,
    );
    spriteCtx.clip();

    const rng = mulberry32(target.seed * 374761393 + 668265263);
    const sizeScale = variant === 'popup' ? 0.9 : 1;
    const count = clamp(Math.round(width / 10.5), 4, 44);
    for (let i = 0; i < count; i++) {
      const tx = 0.015 + rng() * 0.97;
      const depth = confettiCapDepth(target.profile, tx);
      if (depth <= 0.02) {
        rng();
        rng();
        rng();
        rng();
        rng();
        continue;
      }
      const x = tx * width;
      const maxY = Math.max(1.1, maxHeight * depth);
      const y = 0.65 + rng() * Math.max(0.4, maxY - 0.4);
      const w = (2.1 + rng() * 3.0) * sizeScale;
      const h = (1.0 + rng() * 1.05) * sizeScale;
      const rotation = (rng() - 0.5) * 1.8;
      const shapeRoll = rng();
      const shape = shapeRoll < 0.6 ? 0 : shapeRoll < 0.82 ? 1 : 2;
      const color = pickColor(rng);
      const alpha = clamp((0.58 + rng() * 0.34) * Math.max(0.2, particleConfig.opacityScale), 0.25, 0.96);
      spriteCtx.save();
      spriteCtx.translate(x, y);
      spriteCtx.rotate(rotation);
      spriteCtx.fillStyle = rgba(PALETTE[theme][color], alpha);
      drawFleckShape(spriteCtx, shape, w, h);
      if (shape === 0) {
        spriteCtx.fillStyle = rgba(
          theme === 'dark' ? [255, 249, 230] : [255, 248, 226],
          alpha * 0.35,
        );
        spriteCtx.fillRect(-w / 2, -h / 2, w, Math.max(0.35, h * 0.28));
      }
      spriteCtx.restore();
    }
    spriteCtx.restore();
    return sprite;
  };

  const ensureCapSprite = (target: ConfettiTarget) => {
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
    if (!target.capOverlay) {
      const host = target.el as HTMLElement;
      const computed = window.getComputedStyle(host);
      if (computed.position === 'static') {
        host.dataset.aquaNewYearPos = 'static';
        host.style.position = 'relative';
      }
      const overlay = document.createElement('div');
      overlay.className = 'aqua-new-year-cap';
      overlay.setAttribute('aria-hidden', 'true');
      overlay.style.position = 'absolute';
      overlay.style.inset = '0 auto auto 0';
      overlay.style.overflow = 'hidden';
      overlay.style.pointerEvents = 'none';
      overlay.style.zIndex = '2';
      const image = document.createElement('img');
      image.alt = '';
      image.draggable = false;
      image.style.display = 'block';
      image.style.width = '100%';
      image.style.height = 'auto';
      image.style.maxWidth = 'none';
      image.src = sprite.toDataURL();
      overlay.appendChild(image);
      host.appendChild(overlay);
      target.capOverlay = overlay;
      capOverlayMap.set(target.el, overlay);
    }
  };

  const measureRect = (el: Element): Rect => {
    const bounding = el.getBoundingClientRect();
    return {
      x: bounding.left - view.left,
      y: bounding.top - view.top,
      w: bounding.width,
      h: bounding.height,
    };
  };

  const CONTENT_RECT_SELECTOR = [
    'button',
    'a',
    'input',
    'select',
    'textarea',
    'img',
    'svg',
    'video',
    'canvas',
    '[role="button"]',
    '[role="link"]',
    '[role="alert"]',
    '[role="dialog"]',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',');

  const SURFACE_RECT_SELECTOR = [
    'section',
    'article',
    'aside',
    'header',
    'footer',
    'form',
    'dialog',
    '[role="dialog"]',
    '[role="alert"]',
    '[role="status"]',
    '[class*="card"]',
    '[class*="panel"]',
    '[class*="modal"]',
    '[class*="dialog"]',
    '[class*="choice"]',
    '[class*="pill"]',
    '[class*="box"]',
    '[class*="topbar"]',
    '[class*="step"]',
    '[style*="background"]',
    '[style*="border"]',
  ].join(',');

  const invalidateContentRects = () => {
    contentRectsDirty = true;
  };

  const collectContentRects = (): { sensitive: Rect[]; layout: Rect[] } => {
    const sensitive: Rect[] = [];
    const layout: Rect[] = [];
    const root: ParentNode = modalDialog ?? document.body;
    const pushRect = (
      target: Rect[],
      left: number,
      top: number,
      width: number,
      height: number,
    ) => {
      if (width < 2 || height < 2) return;
      const x = left - view.left;
      const y = top - view.top;
      if (x + width <= 0 || x >= view.width || y + height <= 0 || y >= view.height) return;
      target.push({ x, y, w: width, h: height });
    };
    const pushBoth = (left: number, top: number, width: number, height: number) => {
      pushRect(sensitive, left, top, width, height);
      pushRect(layout, left, top, width, height);
    };
    const isVisible = (style: CSSStyleDeclaration) => {
      const opacity = parseFloat(style.opacity);
      return (
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        style.visibility !== 'collapse' &&
        (!Number.isFinite(opacity) || opacity >= 0.08)
      );
    };

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node: Node | null = walker.nextNode();
    while (node) {
      const text = node.nodeValue;
      const parent = node.parentElement;
      if (text && text.trim() && parent && !host.contains(parent)) {
        const hiddenAncestor = parent.closest(
          'script,style,noscript,template,[aria-hidden="true"],[inert]',
        );
        if (!hiddenAncestor) {
          const style = window.getComputedStyle(parent);
          if (isVisible(style)) {
            const range = document.createRange();
            range.selectNodeContents(node);
            const rectList = range.getClientRects();
            for (let i = 0; i < rectList.length; i++) {
              const r = rectList[i];
              pushBoth(r.left, r.top, r.width, r.height);
            }
          }
        }
      }
      node = walker.nextNode();
    }

    const elements = Array.from(root.querySelectorAll(CONTENT_RECT_SELECTOR));
    for (const el of elements) {
      if (host.contains(el) || el.getClientRects().length === 0) continue;
      if (el.closest('[inert],[aria-hidden="true"]')) continue;
      const style = window.getComputedStyle(el);
      if (!isVisible(style)) continue;
      const r = el.getBoundingClientRect();
      pushBoth(r.left, r.top, r.width, r.height);
    }

    const hasSurface = (style: CSSStyleDeclaration) => {
      const background = style.backgroundColor;
      const alphaMatch =
        background.match(/^rgba\([^)]*,\s*([\d.]+%?)\s*\)$/i) ||
        background.match(/^[a-z-]+\([^)]*\/\s*([\d.]+%?)\s*\)$/i);
      const alphaRaw = alphaMatch ? alphaMatch[1] : '1';
      const alpha = alphaRaw.endsWith('%')
        ? parseFloat(alphaRaw) / 100
        : parseFloat(alphaRaw);
      const backgroundVisible =
        background !== '' &&
        background !== 'transparent' &&
        (!Number.isFinite(alpha) || alpha > 0.01);
      if (backgroundVisible || (style.backgroundImage && style.backgroundImage !== 'none')) {
        return true;
      }
      if (style.boxShadow && style.boxShadow !== 'none') return true;
      return (
        parseFloat(style.borderTopWidth) > 0.4 ||
        parseFloat(style.borderBottomWidth) > 0.4 ||
        parseFloat(style.borderLeftWidth) > 0.4 ||
        parseFloat(style.borderRightWidth) > 0.4
      );
    };

    const surfaces = Array.from(root.querySelectorAll(SURFACE_RECT_SELECTOR));
    for (const el of surfaces) {
      if (host.contains(el) || el.getClientRects().length === 0) continue;
      if (el.closest('[inert]') || el.matches('canvas[aria-hidden="true"]')) continue;
      const style = window.getComputedStyle(el);
      if (!isVisible(style) || !hasSurface(style)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 20 || r.height < 10) continue;
      if (
        r.left <= view.left + 2 &&
        r.top <= view.top + 2 &&
        r.width >= view.width * 0.96 &&
        r.height >= view.height * 0.96
      ) {
        continue;
      }
      pushRect(layout, r.left, r.top, r.width, r.height);
    }
    return { sensitive, layout };
  };

  const getContentRects = (includeSurfaces = false, force = false): Rect[] => {
    const nowPerf = performance.now();
    if (force || (contentRectsDirty && nowPerf - contentRectsAt > 120) || nowPerf - contentRectsAt > 420) {
      const collected = collectContentRects();
      contentRects = collected.sensitive;
      layoutRects = collected.layout;
      contentRectsAt = nowPerf;
      contentRectsDirty = false;
    }
    return includeSurfaces ? layoutRects : contentRects;
  };

  const fitGreetingFont = (
    el: HTMLDivElement,
    maxWidth: number,
    maxHeight: number,
    maxFont: number,
  ): number => {
    const minFont = 7;
    let high = Math.min(maxFont, maxHeight / 1.15);
    if (high < minFont) return 0;
    el.style.fontSize = `${high}px`;
    if (el.offsetWidth <= maxWidth && el.offsetHeight <= maxHeight) return high;
    let low = minFont;
    el.style.fontSize = `${low}px`;
    if (el.offsetWidth > maxWidth || el.offsetHeight > maxHeight) return 0;
    for (let i = 0; i < 9; i++) {
      const mid = (low + high) / 2;
      el.style.fontSize = `${mid}px`;
      if (el.offsetWidth <= maxWidth && el.offsetHeight <= maxHeight) low = mid;
      else high = mid;
    }
    return low;
  };

  const placeGreeting = (el: HTMLDivElement) => {
    if (view.width <= 8 || view.height <= 8) return;
    const rects = getContentRects(true, true);
    const pad = 2;
    const edgePad = variant === 'popup' ? 3 : 1.5;
    const intervals: Array<[number, number]> = [];
    for (const r of rects) {
      const start = Math.max(0, r.y - pad);
      const end = Math.min(view.height, r.y + r.h + pad);
      if (end > start + 0.5) intervals.push([start, end]);
    }
    intervals.sort((a, b) => a[0] - b[0]);
    const merged: Array<[number, number]> = [];
    for (const [start, end] of intervals) {
      if (merged.length === 0 || start > merged[merged.length - 1][1] + 1) {
        merged.push([start, end]);
      } else {
        const last = merged[merged.length - 1];
        last[1] = Math.max(last[1], end);
      }
    }
    const gaps: Array<{ start: number; span: number }> = [];
    let cursor = 0;
    for (const [start, end] of merged) {
      if (start > cursor + 1) gaps.push({ start: cursor, span: start - cursor });
      cursor = Math.max(cursor, end);
    }
    if (cursor < view.height - 1) gaps.push({ start: cursor, span: view.height - cursor });
    if (gaps.length === 0) return;

    const maxWidth = view.width * (variant === 'popup' ? 0.9 : 0.88);
    const baseFont =
      variant === 'popup'
        ? clamp(Math.min(view.width, view.height) * 0.075, 15, 25)
        : clamp(Math.min(view.width * 0.04, view.height * 0.06), 20, 46);
    const idealCenter = view.height * 0.3;

    let best: { start: number; span: number; size: number; score: number } | null = null;
    for (const gap of gaps) {
      const availableHeight = gap.span - edgePad * 2;
      if (availableHeight < 8) continue;
      const size = fitGreetingFont(el, maxWidth, availableHeight, baseFont);
      if (size <= 0) continue;
      const center = gap.start + gap.span / 2;
      const score =
        size * 10 - Math.abs(center - idealCenter) * 0.05 + Math.min(gap.span, 140) * 0.02;
      if (!best || score > best.score) {
        best = { start: gap.start, span: gap.span, size, score };
      }
    }

    if (!best) {
      const largest = gaps.reduce((a, b) => (b.span > a.span ? b : a), gaps[0]);
      const availableHeight = Math.max(8, largest.span - 2);
      const size = fitGreetingFont(el, maxWidth, availableHeight, baseFont) || 7;
      best = { start: largest.start, span: largest.span, size, score: 0 };
    }

    el.style.fontSize = `${best.size}px`;
    const height = el.offsetHeight;
    let top = best.start + (best.span - height) / 2;
    top = clamp(top, 2, Math.max(2, view.height - height - 2));
    el.style.left = '50%';
    el.style.top = `${top}px`;
  };

  const distanceToRect = (x: number, y: number, r: Rect) => {
    const dx = x < r.x ? r.x - x : x > r.x + r.w ? x - (r.x + r.w) : 0;
    const dy = y < r.y ? r.y - y : y > r.y + r.h ? y - (r.y + r.h) : 0;
    return Math.hypot(dx, dy);
  };

  const pickFireworkAnchor = (
    zone: FireworkZone,
    scale: number,
    burstRadius: number,
  ): { x: number; y: number; scale: number } | null => {
    if (view.width <= 20 || view.height <= 20) return null;
    const rects = getContentRects();
    const variantScale = variant === 'popup' ? 0.8 : 1;
    const radius = Math.max(16, burstRadius * scale * variantScale + 6);
    const topLimit = Math.min(view.height * 0.36, variant === 'popup' ? 235 : 245);
    const edge = 10;
    let minX: number;
    let maxX: number;
    let minY: number;
    let maxY: number;
    let idealX: number;
    let idealY: number;

    if (zone === 'center') {
      const zoneW = Math.min(view.width * 0.32, 320);
      minX = Math.max(edge, view.width / 2 - zoneW / 2);
      maxX = Math.min(view.width - edge, view.width / 2 + zoneW / 2);
      minY = Math.max(edge, view.height * 0.06);
      maxY = Math.min(topLimit, view.height * 0.24 + edge);
      idealX = view.width / 2;
      idealY = minY + (maxY - minY) * 0.45;
    } else if (zone === 'left') {
      minX = edge;
      maxX = Math.max(edge + 1, Math.min(view.width * 0.34, 185));
      minY = edge;
      maxY = Math.max(edge + 1, topLimit);
      idealX = minX + radius * 0.8;
      idealY = minY + radius * 0.8;
    } else {
      maxX = view.width - edge;
      minX = Math.min(maxX - 1, Math.max(view.width * 0.66, view.width - 185));
      minY = edge;
      maxY = Math.max(edge + 1, topLimit);
      idealX = maxX - radius * 0.8;
      idealY = minY + radius * 0.8;
    }

    const cols = view.width < 420 ? 6 : 8;
    const rows = 5;
    const minEdgeClearance = Math.min(radius * 0.58, view.width * 0.1, view.height * 0.1);
    let bestFree: { x: number; y: number; clearance: number; edge: number; score: number } | null = null;
    let bestAny: { x: number; y: number; clearance: number; edge: number; score: number } | null = null;

    for (let row = 0; row < rows; row++) {
      const ty = row / (rows - 1);
      const cy = minY + (maxY - minY) * ty;
      for (let col = 0; col < cols; col++) {
        const tx = col / (cols - 1);
        const cx = minX + (maxX - minX) * tx;
        const edgeClearance = Math.min(cx, cy, view.width - cx, view.height - cy);
        if (edgeClearance < minEdgeClearance) continue;
        let clearance = Infinity;
        for (const r of rects) {
          const distance = distanceToRect(cx, cy, r) - radius;
          if (distance < clearance) clearance = distance;
        }
        if (!Number.isFinite(clearance)) clearance = radius;
        const distIdeal = Math.hypot(cx - idealX, cy - idealY);
        const edgeScore = Math.min(edgeClearance, radius * 0.85) * 1.4;
        const jitter = (Math.random() - 0.5) * 5;
        if (clearance >= 0) {
          const score =
            1000 +
            Math.min(clearance, radius * 0.55) * 4 -
            distIdeal * 0.32 +
            edgeScore +
            jitter;
          if (!bestFree || score > bestFree.score) {
            bestFree = { x: cx, y: cy, clearance, edge: edgeClearance, score };
          }
        } else {
          const score = clearance * 10 - distIdeal * 0.08 + edgeScore * 0.6 + jitter;
          if (!bestAny || score > bestAny.score) {
            bestAny = { x: cx, y: cy, clearance, edge: edgeClearance, score };
          }
        }
      }
    }

    const chosen = bestFree ?? (zone === 'center' ? null : bestAny);
    if (!chosen) return null;
    let effectiveScale = scale;
    if (chosen.clearance < 0) {
      effectiveScale *= clamp(1 + chosen.clearance / (radius * 1.9), 0.45, 0.86);
    }
    if (chosen.edge < radius) {
      effectiveScale *= clamp(0.62 + 0.38 * (chosen.edge / radius), 0.62, 1);
    }
    return {
      x: clamp(chosen.x, 12, Math.max(12, view.width - 12)),
      y: clamp(chosen.y, 12, Math.max(12, view.height - 12)),
      scale: effectiveScale,
    };
  };

  const nextAutoFireworkZone = (): FireworkZone => {
    const roll = Math.random();
    if (roll < 0.16 && lastAutoZone !== 'center') {
      lastAutoZone = 'center';
      return 'center';
    }
    if (lastAutoZone === 'left') {
      lastAutoZone = 'right';
      return 'right';
    }
    lastAutoZone = 'left';
    return 'left';
  };

  const collectHeadings = () => {
    const list: HeadingTarget[] = [];
    const roots: ParentNode[] = modalDialog ? [modalDialog] : [document];
    for (const root of roots) {
      const elements = Array.from(root.querySelectorAll(EFFECT_HEADING_SELECTOR));
      for (const el of elements) {
        if (el.getClientRects().length === 0) continue;
        const rect = measureRect(el);
        if (rect.w < 18 || rect.h < 8) continue;
        if (rect.x + rect.w < 0 || rect.x > view.width || rect.y + rect.h < 0 || rect.y > view.height) {
          continue;
        }
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        const opacity = parseFloat(style.opacity);
        if (Number.isFinite(opacity) && opacity < 0.2) continue;
        if (!modalDialog && isTopEdgeOccluded(el, rect)) continue;
        list.push({ el, rect, state: headingStateFor(el) });
        if (list.length >= 10) break;
      }
    }
    activeHeadings = list;
  };

  const findYearMarkAnchor = (): YearMarkAnchor | null => {
    if (modalDialog || view.width < 180 || view.height < 160) return null;
    const w = 42;
    const h = 15;
    const candidates: YearMarkAnchor[] = [
      { x: view.width - w - 12, y: 9, w, h },
      { x: view.width - w - 12, y: view.height - h - 10, w, h },
      { x: 12, y: view.height - h - 10, w, h },
      { x: 12, y: 9, w, h },
    ];
    const elements = Array.from(
      document.querySelectorAll(
        'button, a, input, select, textarea, img, svg, canvas, h1, h2, h3, h4, h5, h6, p, label, span, strong, small, code, time, summary, [role="button"], [role="link"], [tabindex]',
      ),
    );
    for (const candidate of candidates) {
      const clientLeft = view.left + candidate.x - 3;
      const clientTop = view.top + candidate.y - 3;
      const clientRight = clientLeft + candidate.w + 6;
      const clientBottom = clientTop + candidate.h + 6;
      let blocked = false;
      for (const el of elements) {
        if (host.contains(el) || el.getClientRects().length === 0) continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;
        if (
          r.right > clientLeft &&
          r.left < clientRight &&
          r.bottom > clientTop &&
          r.top < clientBottom
        ) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      const hit = document.elementFromPoint(
        view.left + candidate.x + candidate.w / 2,
        view.top + candidate.y + candidate.h / 2,
      );
      if (hit && host.contains(hit)) continue;
      return candidate;
    }
    return null;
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

    const dpr = variant === 'popup' ? clamp(window.devicePixelRatio || 1, 1, 1.5) : 1;
    const prevDpr = view.dpr;
    const pixelWidth = Math.max(1, Math.round(width * dpr));
    const pixelHeight = Math.max(1, Math.round(height * dpr));
    let resized =
      !hasView || Math.abs(width - oldWidth) > 0.5 || Math.abs(height - oldHeight) > 0.5;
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

  const refreshTargets = () => {
    const previousTargets = activeCaps;
    const nextTargets: ConfettiTarget[] = [];
    if (!accumulationConfig.enabled || maxHeightScale <= 0) {
      activeCaps = nextTargets;
    } else if (modalDialog) {
      const rect: Rect = { x: 0, y: 0, w: view.width, h: view.height };
      if (rect.w >= 36 && rect.h >= 16) {
        const target = buildCapTarget(modalDialog, rect);
        target.radius = elementRadius(modalDialog, rect);
        nextTargets.push(target);
      }
      activeCaps = nextTargets;
    } else {
      const elements = Array.from(document.querySelectorAll(EFFECT_SURFACE_SELECTOR));
      for (const el of elements) {
        const rect = measureRect(el);
        if (!isTargetEligible(el, rect)) continue;
        nextTargets.push(buildCapTarget(el, rect));
      }
      activeCaps = nextTargets;
    }
    const nextElements = new Set(nextTargets.map(target => target.el));
    for (const previous of previousTargets) {
      if (!previous.el.isConnected) {
        previous.capOverlay?.remove();
        capOverlayMap.delete(previous.el);
      } else if (!nextElements.has(previous.el)) {
        // Keep decorations attached to connected containers across scrolling so
        // they never disappear when moving off-screen and back.
        nextTargets.push(previous);
      }
    }
    for (const target of activeCaps) ensureCapSprite(target);
    collectHeadings();
    yearMarkAnchor = findYearMarkAnchor();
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
      for (const heading of activeHeadings) {
        heading.rect = measureRect(heading.el);
      }
      rectsDirty = false;
      return;
    }
    for (const target of activeCaps) {
      if (!target.el.isConnected) {
        targetsDirty = true;
        continue;
      }
      const rect = measureRect(target.el);
      target.rect.x = rect.x;
      target.rect.y = rect.y;
      target.rect.w = rect.w;
      target.rect.h = rect.h;
    }
    for (const heading of activeHeadings) {
      if (!heading.el.isConnected) {
        targetsDirty = true;
        continue;
      }
      heading.rect = measureRect(heading.el);
    }
    rectsDirty = false;
  };

  const syncScene = (now: number, force = false) => {
    const dialogChanged = attachHost();
    const measurement = measureView();
    if (dialogChanged || (measurement.resized && layoutDirty) || force) {
      targetsDirty = true;
    }
    if (dialogChanged) {
      invalidateContentRects();
      if (greetingEl) placeGreeting(greetingEl);
    }
    if (measurement.resized) {
      const reset = dialogChanged || !hasView;
      if (!reset) rescaleConfetti(measurement.oldWidth, measurement.oldHeight);
      resizePopulation(reset);
      targetsDirty = true;
      rectsDirty = true;
      invalidateContentRects();
      if (greetingEl) placeGreeting(greetingEl);
    } else if (confetti.length === 0 && desiredConfettiCount() > 0) {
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
    w: number,
    h: number,
    rotation: number,
    spin: number,
    color: number,
    shape: number,
    life: number,
  ) => {
    const maxFragments = Math.max(1, Math.floor(interactionConfig.maxFragments));
    let fragment: ConfettiFragment;
    if (fragments.length < maxFragments) {
      fragment = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        w: 0,
        h: 0,
        rotation: 0,
        spin: 0,
        color: 0,
        shape: 0,
        life: 0,
        maxLife: 0,
        phase: 0,
      };
      fragments.push(fragment);
    } else {
      fragment = fragments[fragmentCursor % fragments.length];
      fragmentCursor++;
    }
    fragment.x = x;
    fragment.y = y;
    fragment.vx = vx;
    fragment.vy = vy;
    fragment.w = w;
    fragment.h = h;
    fragment.rotation = rotation;
    fragment.spin = spin;
    fragment.color = color;
    fragment.shape = shape;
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
    const chance = clamp(0.28 + speedFactor * 0.68, 0, 1);
    if (Math.random() > chance) return;
    const count = 1 + Math.floor(speedFactor * 2.3 + Math.random() * 0.9);
    const speedNorm = clamp(speed / 1100, 0, 1);
    const sizeScale = variant === 'popup' ? 0.88 : 1;
    const rng = mulberry32(Math.floor(Math.random() * 0x7fffffff));
    for (let i = 0; i < count; i++) {
      const spread = Math.random() - 0.5;
      const vx =
        dirX * speed * 0.17 * speedNorm + spread * (38 + speedFactor * 95) * drift;
      const vy =
        -8 -
        Math.random() * (10 + speedFactor * 34) +
        clamp(dirY * speed * 0.055, -24, 24);
      const w = (2.4 + rng() * 2.8) * sizeScale;
      const h = (1.2 + rng() * 1.1) * sizeScale;
      const shapeRoll = rng();
      addFragment(
        x + spread * 9,
        y + Math.random() * 2.6,
        vx,
        vy,
        w,
        h,
        rng() * TWO_PI,
        (rng() - 0.5) * 11,
        pickColor(rng),
        shapeRoll < 0.62 ? 0 : shapeRoll < 0.84 ? 1 : 2,
        0.7 + Math.random() * 0.85,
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
        return;
      }
    }
    if (holes.length >= 260) holes.shift();
    holes.push({ x, y, r, alpha, life: 1 });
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
          confettiCapDepth(cap.profile, clamp(lx / cap.rect.w, 0, 1)) * cap.maxHeight,
          0,
          stripHeight - 1,
        );
        const capBottom = Math.max(0.3, thickness + 1.4) * amount;
        if (ly > capBottom + 2.6) continue;
        const localY = clamp(ly, 0, Math.max(0.2, capBottom + 0.6));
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
    }
  };

  const updateFragments = (dt: number) => {
    if (fragments.length === 0) return;
    const gravity = Math.max(0, interactionConfig.fragmentGravity);
    const drift = Math.max(0, interactionConfig.fragmentDrift);
    const drag = Math.exp(-0.85 * dt);
    for (let i = fragments.length - 1; i >= 0; i--) {
      const fragment = fragments[i];
      fragment.life -= dt;
      if (
        fragment.life <= 0 ||
        fragment.y > view.height + 14 ||
        fragment.x < -28 ||
        fragment.x > view.width + 28
      ) {
        fragments[i] = fragments[fragments.length - 1];
        fragments.pop();
        continue;
      }
      fragment.vy += gravity * dt;
      fragment.vx *= drag;
      fragment.x +=
        (fragment.vx + Math.sin(fragment.life * 6 + fragment.phase) * 10 * drift) * dt;
      fragment.y += fragment.vy * dt;
      fragment.rotation += fragment.spin * dt;
    }
  };

  const maxSparks = variant === 'popup' ? 72 : 124;

  const addSpark = (
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    color: number,
    life: number,
    gravity: number,
  ) => {
    let spark: Spark;
    if (sparks.length < maxSparks) {
      spark = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 1,
        color: 0,
        life: 0,
        maxLife: 0,
        phase: 0,
        gravity: 0,
      };
      sparks.push(spark);
    } else {
      spark = sparks[sparkCursor % sparks.length];
      sparkCursor++;
    }
    spark.x = x;
    spark.y = y;
    spark.vx = vx;
    spark.vy = vy;
    spark.size = size;
    spark.color = color;
    spark.life = life;
    spark.maxLife = life;
    spark.phase = Math.random() * TWO_PI;
    spark.gravity = gravity;
  };

  const emitPointerSparkles = (
    x: number,
    y: number,
    dx: number,
    dy: number,
    speed: number,
  ) => {
    if (!pointerInteractionEnabled()) return;
    const nowPerf = performance.now();
    if (lastSparkTokenAt === 0) lastSparkTokenAt = nowPerf;
    const tokenDt = clamp((nowPerf - lastSparkTokenAt) / 1000, 0, 0.12);
    lastSparkTokenAt = nowPerf;
    sparkTokens = Math.min(5, sparkTokens + tokenDt * 36);
    const distance = Math.hypot(dx, dy);
    sparkCarry += distance;
    const threshold = speed > 700 ? 8 : speed > 280 ? 11 : 15;
    if (sparkCarry < threshold || sparkTokens < 1 || nowPerf - lastSparkEmitAt < 16) return;
    sparkCarry = 0;
    lastSparkEmitAt = nowPerf;
    sparkTokens -= 1;

    const speedNorm = clamp(speed / 1200, 0, 1);
    const dirX = distance > 0.001 ? dx / distance : 0;
    const dirY = distance > 0.001 ? dy / distance : 0;
    const count = speed > 720 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const rng = mulberry32(Math.floor(Math.random() * 0x7fffffff));
      const angle = rng() * TWO_PI;
      const spread = 12 + speedNorm * 44;
      const vx = dirX * speed * 0.055 * speedNorm + Math.cos(angle) * spread;
      const vy = dirY * speed * 0.045 * speedNorm + Math.sin(angle) * spread - 7;
      addSpark(
        x + (rng() - 0.5) * 5,
        y + (rng() - 0.5) * 5,
        vx,
        vy,
        (0.95 + rng() * 1.25 + speedNorm * 0.7) * (variant === 'popup' ? 0.9 : 1),
        pickColor(rng, true),
        0.42 + rng() * 0.48,
        18 + speedNorm * 16,
      );
    }
  };

  const updateSparks = (dt: number) => {
    if (sparks.length === 0) return;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const spark = sparks[i];
      spark.life -= dt;
      if (spark.life <= 0) {
        sparks[i] = sparks[sparks.length - 1];
        sparks.pop();
        continue;
      }
      const drag = Math.exp(-3.0 * dt);
      spark.vx *= drag;
      spark.vy = spark.vy * drag + spark.gravity * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
    }
  };

  const maxFireworkParticles = variant === 'popup' ? 180 : 270;

  const spawnFirework = (
    originX: number,
    originY: number,
    scale: number,
    large: boolean,
  ) => {
    if (view.width <= 0 || view.height <= 0) return;
    const x = clamp(originX, 14, Math.max(14, view.width - 14));
    const y = clamp(originY, 14, Math.max(14, view.height - 14));
    const variantScale = variant === 'popup' ? 0.8 : 1;
    const baseCount = variant === 'popup' ? (large ? 22 : 15) : (large ? 32 : 22);
    const remaining = maxFireworkParticles - fireworkParticles.length;
    const count = Math.max(0, Math.min(baseCount, remaining - 1));
    if (count <= 0) return;
    const rng = mulberry32(Math.floor(Math.random() * 0x7fffffff));
    const pattern = Math.floor(rng() * 3); // 0 = ring, 1 = peony, 2 = willow
    const ringOffset = rng() * TWO_PI;
    const primary = pickFireworkColor(rng);
    let secondary = pickFireworkColor(rng);
    if (secondary === primary) {
      secondary = (primary + 1 + Math.floor(rng() * 4)) % FIREWORK_PALETTE[theme].length;
    }
    rings.push({
      x,
      y,
      age: 0,
      maxAge: pattern === 2 ? 0.8 : 0.7,
      maxRadius: (large ? 54 : 40) * scale * variantScale * (0.86 + rng() * 0.32),
      color: primary,
    });
    if (rings.length > 12) rings.shift();

    const commitParticle = (particle: FireworkParticle) => {
      if (fireworkParticles.length < maxFireworkParticles) {
        fireworkParticles.push(particle);
      } else {
        const target = fireworkParticles[fireworkCursor % fireworkParticles.length];
        fireworkCursor++;
        target.x = particle.x;
        target.y = particle.y;
        target.vx = particle.vx;
        target.vy = particle.vy;
        target.size = particle.size;
        target.color = particle.color;
        target.life = particle.life;
        target.maxLife = particle.maxLife;
        target.phase = particle.phase;
        target.gravity = particle.gravity;
        target.drag = particle.drag;
        target.trail = particle.trail;
      }
    };

    const speedBase = (large ? 120 : 96) * scale * variantScale;
    for (let i = 0; i < count; i++) {
      let angleJitter = 0.18;
      let speedFactor = 0.8 + rng() * 0.24;
      let life = 0.82 + rng() * 0.5;
      let gravity = 30 + rng() * 10;
      let drag = 1.25 + rng() * 0.3;
      let trail = 0.95;
      if (pattern === 1) {
        angleJitter = 0.62;
        speedFactor = 0.46 + rng() * 0.72;
        life = 0.75 + rng() * 0.55;
        gravity = 28 + rng() * 12;
        drag = 1.3 + rng() * 0.35;
        trail = 1.2;
      } else if (pattern === 2) {
        angleJitter = 0.34;
        speedFactor = 0.42 + rng() * 0.48;
        life = 1.1 + rng() * 0.6;
        gravity = 48 + rng() * 16;
        drag = 0.9 + rng() * 0.3;
        trail = 1.65;
      }
      const angle = ringOffset + (i / count) * TWO_PI + (rng() - 0.5) * angleJitter;
      const speed = speedBase * speedFactor;
      const color =
        pattern === 0
          ? rng() < 0.86
            ? primary
            : secondary
          : rng() < 0.68
            ? primary
            : secondary;
      commitParticle({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: (1.15 + rng() * 1.2) * (variant === 'popup' ? 0.95 : 1),
        color,
        life,
        maxLife: life,
        phase: rng() * TWO_PI,
        gravity,
        drag,
        trail,
      });
    }
    if (count > 0) {
      const coreLife = 0.26;
      commitParticle({
        x,
        y,
        vx: 0,
        vy: 0,
        size: (large ? 3.2 : 2.4) * variantScale,
        color: pattern === 2 ? 1 : 0,
        life: coreLife,
        maxLife: coreLife,
        phase: 0,
        gravity: 0,
        drag: 0,
        trail: 0,
      });
    }
  };

  const updateFireworksState = (dt: number) => {
    for (let i = rings.length - 1; i >= 0; i--) {
      const ring = rings[i];
      ring.age += dt;
      if (ring.age >= ring.maxAge) {
        rings.splice(i, 1);
      }
    }

    const pointerFxOn =
      pointerInteractionEnabled() &&
      interactionConfig.airborneWind &&
      pointer.strength > 0.01;
    const fxRadius = pointerFxOn
      ? Math.min(pointerInfluenceRadius(), variant === 'popup' ? 92 : 118)
      : 0;
    const fxRadiusSq = fxRadius * fxRadius;
    const pointerSpeed = Math.hypot(pointer.vx, pointer.vy);
    const speedNorm = clamp(pointerSpeed / 1100, 0, 1);
    const wakeX = pointerSpeed > 0.01 ? pointer.vx / pointerSpeed : 0;
    const wakeY = pointerSpeed > 0.01 ? pointer.vy / pointerSpeed : 0;
    const forceBase =
      (variant === 'popup' ? 230 : 310) * Math.max(0, interactionConfig.scatterStrength);
    const wakeBase = 390 * speedNorm * Math.max(0, interactionConfig.windStrength);

    for (let i = fireworkParticles.length - 1; i >= 0; i--) {
      const particle = fireworkParticles[i];
      particle.life -= dt;
      if (
        particle.life <= 0 ||
        particle.y > view.height + 24 ||
        particle.x < -30 ||
        particle.x > view.width + 30
      ) {
        fireworkParticles[i] = fireworkParticles[fireworkParticles.length - 1];
        fireworkParticles.pop();
        continue;
      }
      if (pointerFxOn) {
        const dx = particle.x - pointer.x;
        const dy = particle.y - pointer.y;
        const distSq = dx * dx + dy * dy;
        if (distSq > 0.01 && distSq < fxRadiusSq) {
          const dist = Math.sqrt(distSq);
          const falloff = 1 - dist / fxRadius;
          const radial =
            forceBase * falloff * falloff * pointer.strength * (0.3 + speedNorm * 0.7);
          const wake = wakeBase * falloff * pointer.strength;
          particle.vx += ((dx / dist) * radial + wakeX * wake) * dt;
          particle.vy += ((dy / dist) * radial + wakeY * wake * 0.7) * dt;
        }
      }
      const drag = Math.exp(-Math.max(0, particle.drag) * dt);
      particle.vx *= drag;
      particle.vy = particle.vy * drag + particle.gravity * dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
    }
  };

  const scheduleNextAutoFirework = (base = elapsedSeconds) => {
    const interval =
      variant === 'popup' ? 4.6 + Math.random() * 3.6 : 3.2 + Math.random() * 3.4;
    nextAutoFireworkAt = base + interval;
  };

  const spawnAnchoredFirework = (zone: FireworkZone, scale: number, large: boolean) => {
    const anchor = pickFireworkAnchor(zone, scale, large ? 54 : 40);
    if (!anchor) return false;
    spawnFirework(anchor.x, anchor.y, anchor.scale, large);
    return true;
  };

  const clearCelebrationTimers = () => {
    for (const id of celebrationTimers.splice(0)) window.clearTimeout(id);
  };

  const endCelebration = () => {
    if (!celebrationActive && host.dataset.aquaCelebration !== 'active') return;
    celebrationActive = false;
    delete host.dataset.aquaCelebration;
    for (const piece of confetti) {
      if (piece.bonus) piece.life = Math.min(piece.life, 0.8 + Math.random() * 1.15);
    }
    scheduleNextAutoFirework();
    if (reduced) requestStaticRender();
  };

  const startCelebration = () => {
    if (!celebrationConfig || stopped || disposed || reducedMotionHidden()) return;
    celebrationActive = true;
    host.dataset.aquaCelebration = 'active';
    const duration = Math.max(1, celebrationConfig.durationSeconds);
    const fadeSeconds = Math.min(1.1, duration * 0.24);

    const greeting = document.createElement('div');
    greeting.className = 'midnight-greeting';
    greeting.dataset.aquaMidnightGreeting = 'true';
    greeting.textContent = `🎉 Happy New Year ${getNewYearTargetYear(new Date())} 🎆`;
    greeting.setAttribute('aria-hidden', 'true');
    host.appendChild(greeting);
    greetingEl = greeting;
    placeGreeting(greeting);
    void greeting.offsetWidth;
    greeting.classList.add('is-visible');

    const hideId = window.setTimeout(() => {
      greeting.classList.remove('is-visible');
    }, Math.max(0, duration - fadeSeconds) * 1000);
    const removeId = window.setTimeout(() => {
      greeting.remove();
      if (greetingEl === greeting) greetingEl = null;
    }, duration * 1000 + 900);
    const endId = window.setTimeout(() => endCelebration(), duration * 1000);
    celebrationTimers.push(hideId, removeId, endId);

    if (!reduced) {
      resizePopulation(false, true);
      const initial = Math.max(0, Math.floor(celebrationConfig.initialFireworks));
      const zones: FireworkZone[] = ['left', 'right', 'center'];
      for (let i = 0; i < initial; i++) {
        const zone = zones[i % zones.length];
        if (spawnAnchoredFirework(zone, 1.0, true)) continue;
        if (spawnAnchoredFirework(zone === 'left' ? 'right' : 'left', 0.85, true)) continue;
        const x = view.width * (0.25 + 0.5 * ((i + 0.5) / Math.max(1, initial)));
        const y = view.height * (0.16 + (i % 2) * 0.12);
        spawnFirework(x, y, 0.85, true);
      }
      nextCelebrationFireworkAt =
        elapsedSeconds + Math.max(0.5, celebrationConfig.fireworkIntervalSeconds);
    }
    if (reduced) requestStaticRender();
  };

  const scheduleMidnightCelebration = () => {
    if (!celebrationConfig || stopped || disposed || celebrationTimer !== null) return;
    const target = getMidnightCelebrationTime(event);
    if (!target) return;
    const delay = target.getTime() - Date.now();
    if (delay <= 0 || delay > 2_147_000_000) return;
    celebrationTimer = window.setTimeout(() => {
      celebrationTimer = null;
      if (stopped || disposed) return;
      const targetTime = getMidnightCelebrationTime(event);
      if (!targetTime) return;
      const now = new Date();
      if (now.getTime() < targetTime.getTime()) {
        scheduleMidnightCelebration();
        return;
      }
      const key = `${event.id}:${targetTime.getTime()}`;
      const alreadyCelebrated = celebratedMidnightKeys.has(key);
      if (
        !shouldTriggerMidnightCelebration(event, {
          mountedAt,
          now,
          hidden: document.hidden,
          alreadyCelebrated,
        })
      ) {
        return;
      }
      if (reducedMotionHidden()) return;
      celebratedMidnightKeys.add(key);
      startCelebration();
    }, delay + 12);
  };

  const INTERACTIVE_SELECTOR =
    'button, a, input, textarea, select, label, summary, [role="button"], [role="link"], [role="menuitem"], [role="tab"], [role="option"], [role="checkbox"], [role="switch"], [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

  const triggerCelebrationAt = (
    clientX: number,
    clientY: number,
    target: Element | null,
  ) => {
    if (stopped || disposed || !pointerInteractionEnabled()) return;
    const x = clientX - view.left;
    const y = clientY - view.top;
    if (x < 0 || y < 0 || x > view.width || y > view.height) return;
    const nowPerf = performance.now();
    if (nowPerf - lastClickBurstAt < 90) return;
    lastClickBurstAt = nowPerf;
    const interactive = Boolean(target?.closest(INTERACTIVE_SELECTOR));
    if (interactive) {
      const rng = mulberry32(Math.floor(Math.random() * 0x7fffffff));
      const count = variant === 'popup' ? 7 : 10;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * TWO_PI + (rng() - 0.5) * 0.5;
        const speed = 20 + rng() * 60;
        addSpark(
          x + Math.cos(angle) * 2,
          y + Math.sin(angle) * 2,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed - 6,
          (1.1 + rng() * 1.3) * (variant === 'popup' ? 0.88 : 1),
          pickColor(rng, true),
          0.55 + rng() * 0.5,
          24,
        );
      }
      return;
    }
    if (fireworkParticles.length < maxFireworkParticles - 4) {
      spawnFirework(x, y, 1.05, true);
    }
  };

  const onClick = (event: MouseEvent) => {
    if (event.button !== 0) return;
    if (lastTouchTriggerAt > 0 && performance.now() - lastTouchTriggerAt < 850) {
      const capabilities = (
        event as MouseEvent & { sourceCapabilities?: { firesTouchEvents?: boolean } }
      ).sourceCapabilities;
      if (event.detail > 0 || capabilities?.firesTouchEvents) return;
    }
    const target = event.target instanceof Element ? event.target : null;
    let clientX = event.clientX;
    let clientY = event.clientY;
    if (clientX === 0 && clientY === 0 && event.detail === 0 && target) {
      const rect = target.getBoundingClientRect();
      clientX = rect.left + rect.width / 2;
      clientY = rect.top + rect.height / 2;
    }
    triggerCelebrationAt(clientX, clientY, target);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
    if (!event.isPrimary) return;
    lastTouchTriggerAt = performance.now();
    const target = event.target instanceof Element ? event.target : null;
    triggerCelebrationAt(event.clientX, event.clientY, target);
  };

  const updateConfetti = (now: number, dt: number) => {
    const time = now / 1000;
    const width = view.width;
    const height = view.height;
    const wind =
      (Math.sin(time * 0.23) * 7 + Math.sin(time * 0.07 + 1.3) * 4) *
      Math.max(0, particleConfig.windStrength);
    const pointerRadius = pointerInfluenceRadius();
    const pointerRadiusSq = pointerRadius * pointerRadius;
    const pointerActive =
      pointer.strength > 0.01 && interactionConfig.airborneWind;
    const forceBase =
      (variant === 'popup' ? 320 : 400) *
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
      500 * speedNorm * Math.max(0, interactionConfig.windStrength);
    const proximityStrength = pointer.strength * (0.32 + speedNorm * 0.68);

    const recycle = (index: number, piece: ConfettiPiece) => {
      const target = desiredConfettiCount();
      if (confetti.length > target) {
        confetti[index] = confetti[confetti.length - 1];
        confetti.pop();
        return false;
      }
      const keepBonus = celebrationActive && piece.bonus;
      resetConfetti(piece, false, keepBonus);
      return true;
    };

    for (let i = confetti.length - 1; i >= 0; i--) {
      const piece = confetti[i];
      piece.life -= dt;
      if (piece.life <= 0) {
        recycle(i, piece);
        continue;
      }

      const sway =
        Math.sin(time * piece.driftFreq + piece.phase) * piece.driftAmp +
        wind * (0.35 + piece.z * 0.65);
      if (pointerActive) {
        const dx = piece.x - pointer.x;
        const dy = piece.y - pointer.y;
        const distSq = dx * dx + dy * dy;
        if (distSq > 0.01 && distSq < pointerRadiusSq) {
          const dist = Math.sqrt(distSq);
          const falloff = 1 - dist / pointerRadius;
          const depth = 0.5 + piece.z * 0.75;
          const radial = forceBase * falloff * falloff * depth * proximityStrength;
          const wake = wakeBase * falloff * (0.35 + piece.z * 0.65) * pointer.strength;
          const ax = (dx / dist) * radial + wakeX * wake;
          const ay = (dy / dist) * radial + wakeY * wake * 0.6;
          piece.pushX += ax * dt;
          piece.pushY += ay * dt;
        }
      }
      piece.pushX *= damping;
      piece.pushY *= damping;
      const maxPush = 260;
      const pushSpeed = Math.hypot(piece.pushX, piece.pushY);
      if (pushSpeed > maxPush) {
        const scale = maxPush / pushSpeed;
        piece.pushX *= scale;
        piece.pushY *= scale;
      }
      piece.x += (sway + piece.pushX) * dt;
      piece.y += (piece.fall + piece.pushY) * dt;
      piece.rotation +=
        piece.spin * dt * (1 + clamp(Math.hypot(piece.pushX, piece.pushY) / 240, 0, 2));
      piece.flipPhase += piece.flipSpeed * dt;

      const edgePad = Math.max(piece.w, piece.h) + 4;
      if (piece.y > height + edgePad + 8) {
        recycle(i, piece);
        continue;
      }
      if (piece.x < -edgePad) {
        piece.x = width + edgePad;
        piece.pushX = 0;
      } else if (piece.x > width + edgePad) {
        piece.x = -edgePad;
        piece.pushX = 0;
      }
    }
  };

  const updateAutoFireworks = () => {
    if (elapsedSeconds >= nextAutoFireworkAt) {
      scheduleNextAutoFirework();
      if (fireworkParticles.length < maxFireworkParticles * 0.7) {
        let zone = nextAutoFireworkZone();
        let scale =
          variant === 'popup' ? 0.88 + Math.random() * 0.12 : 0.9 + Math.random() * 0.14;
        const large = false;
        if (zone === 'center') {
          scale *= 0.78;
        }
        if (!spawnAnchoredFirework(zone, scale, large)) {
          zone = zone === 'left' ? 'right' : 'left';
          if (!spawnAnchoredFirework(zone, scale, large)) {
            spawnAnchoredFirework('center', scale * 0.85, large);
          }
        }
      }
    }
    if (
      celebrationActive &&
      celebrationConfig &&
      elapsedSeconds >= nextCelebrationFireworkAt
    ) {
      nextCelebrationFireworkAt =
        elapsedSeconds +
        Math.max(0.55, celebrationConfig.fireworkIntervalSeconds) *
          (0.8 + Math.random() * 0.5);
      if (fireworkParticles.length < maxFireworkParticles * 0.82) {
        const roll = Math.random();
        const zone: FireworkZone = roll < 0.4 ? 'left' : roll < 0.8 ? 'right' : 'center';
        if (!spawnAnchoredFirework(zone, 0.95, true)) {
          spawnAnchoredFirework(zone === 'left' ? 'right' : 'left', 0.9, true);
        }
      }
    }
  };

  const drawEdgeGlow = (target: ConfettiTarget, time: number) => {
    const { x, y, w } = target.rect;
    if (w < 40) return;
    const pulse = reduced
      ? 0.8
      : 0.72 + 0.28 * Math.sin(time * 0.75 + target.seed * 1.31);
    const kindAlpha =
      target.kind === 'button' ? 0.42 : target.kind === 'dialog' ? 1 : 0.85;
    const alpha = kindAlpha * pulse;
    if (alpha <= 0.01) return;
    const dark = theme === 'dark';
    const gold = dark ? '246, 210, 124' : '196, 143, 37';
    const ice = dark ? '152, 216, 255' : '92, 168, 224';
    const gradient = ctx.createLinearGradient(x, 0, x + w, 0);
    gradient.addColorStop(0, `rgba(${gold}, 0)`);
    gradient.addColorStop(0.16, `rgba(${gold}, 0.9)`);
    gradient.addColorStop(0.48, `rgba(${ice}, 0.62)`);
    gradient.addColorStop(0.82, `rgba(${gold}, 0.9)`);
    gradient.addColorStop(1, `rgba(${gold}, 0)`);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = gradient;
    traceTopEdge(ctx, x, y + 0.5, w, target.radius);
    ctx.globalAlpha = alpha * 0.22;
    ctx.lineWidth = 3.6;
    ctx.stroke();
    ctx.globalAlpha = alpha * 0.78;
    ctx.lineWidth = 0.95;
    ctx.stroke();
    ctx.restore();
  };

  const drawStar = (
    x: number,
    y: number,
    radius: number,
    color: RGB,
    alpha: number,
    angle = 0,
  ) => {
    if (alpha <= 0.004 || radius <= 0.1) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? radius : radius * 0.3;
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = rgba(color, alpha);
    ctx.fill();
    ctx.restore();
  };

  const drawAmbientSparkles = (time: number) => {
    if (ambientSparkles.length === 0) return;
    const palette = FIREWORK_PALETTE[theme];
    const scale = variant === 'popup' ? 0.9 : 1;
    for (const sparkle of ambientSparkles) {
      const phase = sparkle.phase + time * sparkle.speed;
      const twinkle = reduced ? 0.62 : 0.26 + 0.74 * Math.pow(0.5 + 0.5 * Math.sin(phase), 2);
      const driftX = reduced ? 0 : Math.sin(time * 0.28 + sparkle.phase) * sparkle.drift;
      const driftY = reduced ? 0 : Math.cos(time * 0.22 + sparkle.phase * 1.4) * sparkle.drift * 0.6;
      const x = clamp(sparkle.nx * view.width + driftX, 4, Math.max(4, view.width - 4));
      const y = clamp(sparkle.ny * view.height + driftY, 4, Math.max(4, view.height - 4));
      const radius = sparkle.size * scale * (0.82 + twinkle * 0.28);
      const alpha = clamp(
        sparkle.alpha * twinkle * (theme === 'dark' ? 0.9 : 0.78),
        0,
        0.88,
      );
      const color = palette[sparkle.color % palette.length];
      ctx.fillStyle = rgba(color, alpha * 0.12);
      ctx.beginPath();
      ctx.arc(x, y, radius * 2.6, 0, TWO_PI);
      ctx.fill();
      drawStar(x, y, radius, color, alpha, reduced ? 0 : time * 0.12 + sparkle.phase * 0.3);
    }
  };

  const drawHeadingSparkles = (time: number) => {
    for (const heading of activeHeadings) {
      const { x, y, w, h } = heading.rect;
      for (const spark of heading.state.sparks) {
        let sx: number;
        let sy: number;
        if (spark.side === 'left') {
          sx = x - 4.5;
          sy = y + h * (0.22 + spark.offset * 0.5);
          if (sx < 3) continue;
        } else if (spark.side === 'right') {
          sx = x + w + 4.5;
          sy = y + h * (0.22 + spark.offset * 0.5);
          if (sx > view.width - 3) continue;
        } else {
          sx = x + w * (0.42 + spark.offset * 0.45);
          sy = y - 2.6;
          if (sy < 3) continue;
        }
        const twinkle = reduced
          ? 0.78
          : 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(time * spark.speed + spark.phase));
        drawStar(
          sx,
          sy,
          spark.size * (0.85 + twinkle * 0.25),
          PALETTE[theme][spark.color],
          (theme === 'dark' ? 0.62 : 0.5) * twinkle,
          reduced ? 0 : time * 0.18 + spark.phase * 0.15,
        );
      }
    }
  };

  const drawYearMark = (time: number) => {
    if (!yearMarkAnchor) return;
    const { x, y, w, h } = yearMarkAnchor;
    const pulse = reduced ? 0.3 : 0.24 + 0.07 * (0.5 + 0.5 * Math.sin(time * 0.6));
    const dark = theme === 'dark';
    ctx.save();
    ctx.font = `600 ${variant === 'popup' ? 10 : 12}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = dark
      ? `rgba(255, 232, 176, ${pulse + 0.08})`
      : `rgba(150, 101, 22, ${pulse + 0.1})`;
    ctx.fillText(String(getNewYearTargetYear(new Date())), x + w, y + h / 2 + 0.5);
    if (!reduced) {
      drawStar(x + 6, y + h / 2, 2.1, PALETTE[theme][1], 0.32 + pulse * 0.4, time * 0.12);
    }
    ctx.restore();
  };

  const drawCapHoles = (cap: ConfettiTarget) => {
    if (cap.holes.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    for (const hole of cap.holes) {
      const life = clamp(hole.life, 0, 1);
      if (life <= 0.001) continue;
      const radius = hole.r * (0.68 + 0.32 * life);
      if (radius < 0.2) continue;
      const alpha = clamp(hole.alpha * Math.pow(life, 0.8), 0, 1);
      if (alpha <= 0.002) continue;
      const cx = cap.rect.x + hole.x;
      const cy = cap.rect.y + hole.y;
      const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      gradient.addColorStop(0, `rgba(0,0,0,${alpha})`);
      gradient.addColorStop(0.58, `rgba(0,0,0,${alpha * 0.68})`);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, TWO_PI);
      ctx.fill();
    }
    ctx.restore();
  };

  const draw = (now: number) => {
    const time = reduced ? 0 : now / 1000;
    const { width, height } = view;
    ctx.clearRect(0, 0, width, height);
    if (reducedMotionHidden()) return;

    // Keep confetti accumulation cleanly aligned with component edges without
    // drawing detached/stretched horizontal edge-glow lines during scrolling.

    const amount = seasonAmount();
    for (const cap of activeCaps) {
      if (!cap.capOverlay || !cap.sprite) continue;
      const stripHeight = Math.min(cap.rect.h, cap.maxHeight + 4.5);
      const width = Math.max(1, cap.rect.w);
      const height = Math.max(0, stripHeight * amount);
      if (Math.abs(width - cap.capOverlayWidth) > 0.25) {
        cap.capOverlay.style.width = `${width}px`;
        cap.capOverlayWidth = width;
      }
      if (Math.abs(height - cap.capOverlayHeight) > 1) {
        cap.capOverlay.style.height = `${height}px`;
        cap.capOverlayHeight = height;
      }
    }

    if (!modalDialog) {
      const topScrollY = variant !== 'popup' ? (window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0) : 0;
      if (topScrollY < 200) {
        ctx.save();
        if (topScrollY) ctx.translate(0, -topScrollY);
        drawFestivalTopGarland(ctx, event.festival ?? 'new-year', width, height, time, variant);
        ctx.restore();
      }
    }

    drawAmbientSparkles(time);
    drawHeadingSparkles(time);
    drawYearMark(time);

    if (confetti.length > 0) {
      for (const piece of confetti) {
        if (
          piece.x < -piece.w - 8 ||
          piece.x > width + piece.w + 8 ||
          piece.y < -piece.h - 10 ||
          piece.y > height + piece.h + 10
        ) {
          continue;
        }
        let alpha = piece.alpha;
        if (!reduced) {
          const elapsed = piece.maxLife - piece.life;
          const fadeIn = smoothstep(elapsed / 0.35);
          const fadeOut = smoothstep(piece.life / 1.1);
          const bottomFade = clamp((height + 12 - piece.y) / 22, 0, 1);
          alpha *= fadeIn * fadeOut * bottomFade;
        }
        if (alpha <= 0.008) continue;
        const flip = reduced ? 0.78 : 0.25 + 0.75 * Math.abs(Math.cos(piece.flipPhase));
        ctx.save();
        ctx.translate(piece.x, piece.y);
        ctx.rotate(piece.rotation);
        ctx.scale(1, flip);
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.fillStyle = rgba(PALETTE[theme][piece.color], 1);
        drawFleckShape(ctx, piece.shape, piece.w, piece.h);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    if (fragments.length > 0) {
      for (const fragment of fragments) {
        const fade = smoothstep(
          fragment.life / Math.max(0.05, Math.min(0.55, fragment.maxLife)),
        );
        if (fade <= 0.004) continue;
        ctx.save();
        ctx.translate(fragment.x, fragment.y);
        ctx.rotate(fragment.rotation);
        ctx.globalAlpha = clamp(fade * 0.94, 0, 1);
        ctx.fillStyle = rgba(PALETTE[theme][fragment.color], 1);
        drawFleckShape(ctx, fragment.shape, fragment.w, fragment.h);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    if (rings.length > 0) {
      const palette = FIREWORK_PALETTE[theme];
      for (const ring of rings) {
        const t = clamp(ring.age / Math.max(0.05, ring.maxAge), 0, 1);
        const radius = 4 + (ring.maxRadius - 4) * (1 - (1 - t) * (1 - t));
        const color = palette[ring.color % palette.length];
        const alpha = Math.pow(1 - t, 2) * (theme === 'dark' ? 0.34 : 0.27);
        if (alpha <= 0.004) continue;
        ctx.save();
        ctx.strokeStyle = rgba(color, alpha);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, radius, 0, TWO_PI);
        ctx.stroke();
        ctx.strokeStyle = rgba(color, alpha * 0.32);
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.restore();
      }
    }

    if (fireworkParticles.length > 0) {
      const palette = FIREWORK_PALETTE[theme];
      ctx.save();
      ctx.lineCap = 'round';
      for (const particle of fireworkParticles) {
        const fade = smoothstep(
          particle.life / Math.max(0.05, Math.min(0.55, particle.maxLife)),
        );
        if (fade <= 0.006) continue;
        const color = palette[particle.color % palette.length];
        const twinkle = reduced
          ? 0.9
          : 0.76 + 0.24 * (0.5 + 0.5 * Math.sin(time * 10 + particle.phase));
        const alpha = clamp(fade * twinkle * (theme === 'dark' ? 0.98 : 0.94), 0, 1);
        const radius = Math.max(0.35, particle.size * (0.6 + 0.45 * fade));
        const speed = Math.hypot(particle.vx, particle.vy);
        if (!reduced && particle.trail > 0 && alpha > 0.08) {
          ctx.fillStyle = rgba(color, alpha * 0.14);
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, radius * 2.5, 0, TWO_PI);
          ctx.fill();
        }
        if (!reduced && speed > 4 && particle.trail > 0) {
          const tail = (particle.size * 1.1 + Math.min(speed * 0.06, 14)) * particle.trail;
          ctx.strokeStyle = rgba(color, alpha * 0.38);
          ctx.lineWidth = Math.max(0.55, particle.size * 0.6);
          ctx.beginPath();
          ctx.moveTo(particle.x, particle.y);
          ctx.lineTo(
            particle.x - (particle.vx / speed) * tail,
            particle.y - (particle.vy / speed) * tail,
          );
          ctx.stroke();
        }
        if (!reduced && particle.trail > 0 && fade > 0.55 && particle.size > 1.35) {
          drawStar(
            particle.x,
            particle.y,
            radius * 2,
            color,
            alpha * 0.42,
            time * 1.4 + particle.phase,
          );
        }
        ctx.fillStyle = rgba(color, alpha);
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, radius, 0, TWO_PI);
        ctx.fill();
        if (particle.trail > 0) {
          ctx.fillStyle = rgba([255, 252, 242], alpha * 0.5);
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, Math.max(0.25, radius * 0.36), 0, TWO_PI);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    if (sparks.length > 0) {
      for (const spark of sparks) {
        const fade = smoothstep(
          spark.life / Math.max(0.05, Math.min(0.4, spark.maxLife)),
        );
        if (fade <= 0.006) continue;
        const twinkle = reduced
          ? 0.85
          : 0.72 + 0.28 * Math.sin(time * 7 + spark.phase);
        const radius = spark.size * (0.65 + 0.55 * fade) * twinkle;
        const color = PALETTE[theme][spark.color];
        if (radius > 1.15) {
          drawStar(
            spark.x,
            spark.y,
            radius * 1.35,
            color,
            clamp(fade * 0.9, 0, 1),
            reduced ? 0 : time * 0.9 + spark.phase,
          );
        }
        ctx.globalAlpha = clamp(fade * 0.85, 0, 1);
        ctx.fillStyle = rgba(color, 1);
        ctx.beginPath();
        ctx.arc(spark.x, spark.y, Math.max(0.35, radius * 0.55), 0, TWO_PI);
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
      syncScene(now);
    } else if (structureDirty || layoutDirty || now - lastStructureSync > 700) {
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

    updateConfetti(now, dt);
    updateHoles(dt);
    updateFragments(dt);
    updateSparks(dt);
    updateFireworksState(dt);
    updateAutoFireworks();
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
    invalidateContentRects();
    resetPointerSegment();
    if (reduced) requestStaticRender();
  };

  const onScroll = () => {
    // A scroll moves existing decorated surfaces without changing DOM
    // structure. Mark cached rectangles dirty so the next animation frame
    // re-measures positions without forcing a full DOM query on every scroll.
    rectsDirty = true;
    invalidateContentRects();
    resetPointerSegment();
    if (reduced) {
      requestStaticRender();
    } else if (running) {
      updateTargetRects();
      draw(performance.now());
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch' || !pointerInteractionEnabled()) return;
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
      if (distance > 0.2) {
        emitPointerSparkles(x, y, dx, dy, instantSpeed);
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
      setPointerInactive();
    } else if (reduced) {
      if (reducedMotionHidden()) {
        ctx.clearRect(0, 0, view.width, view.height);
      } else {
        requestStaticRender();
      }
    } else {
      nextAutoFireworkAt =
        elapsedSeconds + (variant === 'popup' ? 1.8 : 1.2) + Math.random() * 1.8;
      if (celebrationActive && celebrationConfig) {
        nextCelebrationFireworkAt = Math.max(
          nextCelebrationFireworkAt,
          elapsedSeconds + 0.5,
        );
      }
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
      sparks.length = 0;
      fireworkParticles.length = 0;
      rings.length = 0;
      if (celebrationActive) endCelebration();
      resizePopulation(true);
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
      scheduleNextAutoFirework();
      startLive();
    }
  };

  const mutationObserver = new MutationObserver(records => {
    let relevant = false;
    for (const record of records) {
      if (record.target === host || host.contains(record.target)) continue;
      if (
        Array.from(record.addedNodes).includes(host) ||
        Array.from(record.removedNodes).includes(host)
      ) {
        continue;
      }
      relevant = true;
      break;
    }
    if (!relevant) return;
    targetsDirty = true;
    structureDirty = true;
    rectsDirty = true;
    invalidateContentRects();
    if (greetingEl) placeGreeting(greetingEl);
    if (reduced) requestStaticRender();
  });

  const attachListeners = () => {
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('blur', setPointerInactive);
    document.addEventListener('pointerout', onPointerOut, true);
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('click', onClick, { capture: true, passive: true });
    document.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
    document.body.addEventListener('transitionend', onScroll, true);
    document.body.addEventListener('animationend', onScroll, true);
    if (motionQuery) {
      if (typeof motionQuery.addEventListener === 'function') {
        motionQuery.addEventListener('change', onMotionChange);
      } else if (
        typeof (motionQuery as unknown as { addListener?: (cb: (e: MediaQueryListEvent) => void) => void })
          .addListener === 'function'
      ) {
        (motionQuery as unknown as { addListener: (cb: (e: MediaQueryListEvent) => void) => void }).addListener(
          onMotionChange,
        );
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
    nextAutoFireworkAt =
      (variant === 'popup' ? 1.6 : 0.9) + Math.random() * 1.4;
    scheduleMidnightCelebration();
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
    if (celebrationTimer !== null) {
      window.clearTimeout(celebrationTimer);
      celebrationTimer = null;
    }
    clearCelebrationTimers();
    if (greetingEl) {
      greetingEl.remove();
      greetingEl = null;
    }
    delete host.dataset.aquaCelebration;
    confetti = [];
    fragments.length = 0;
    sparks.length = 0;
    fireworkParticles.length = 0;
    rings.length = 0;
    for (const cap of activeCaps) {
      cap.capOverlay?.remove();
      cap.capOverlay = null;
    }
    document.querySelectorAll<HTMLElement>('.aqua-new-year-cap').forEach((el) => el.remove());
    document.querySelectorAll<HTMLElement>('[data-aqua-new-year-pos="static"]').forEach((el) => {
      el.style.position = '';
      delete el.dataset.aquaNewYearPos;
    });
    activeCaps = [];
    activeHeadings = [];
    yearMarkAnchor = null;
    mutationObserver.disconnect();
    window.removeEventListener('resize', onResize);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('blur', setPointerInactive);
    document.removeEventListener('pointerout', onPointerOut, true);
    document.removeEventListener('scroll', onScroll, true);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.body.removeEventListener('transitionend', onScroll, true);
    document.body.removeEventListener('animationend', onScroll, true);
    if (motionQuery) {
      if (typeof motionQuery.removeEventListener === 'function') {
        motionQuery.removeEventListener('change', onMotionChange);
      } else if (
        typeof (motionQuery as unknown as { removeListener?: (cb: (e: MediaQueryListEvent) => void) => void })
          .removeListener === 'function'
      ) {
        (motionQuery as unknown as { removeListener: (cb: (e: MediaQueryListEvent) => void) => void }).removeListener(
          onMotionChange,
        );
      }
    }
    host.remove();
  };
}





