/**
 * Shared math, geometry, and surface primitives used by bundled seasonal
 * canvas renderers (winter snow and New Year celebration).
 */

export type Theme = 'light' | 'dark';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ViewState {
  left: number;
  top: number;
  width: number;
  height: number;
  dpr: number;
}

export const TWO_PI = Math.PI * 2;

export const clamp = (value: number, min: number, max: number) =>
  value < min ? min : value > max ? max : value;

export const smoothstep = (value: number) => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};

export function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = clamp(radius, 0, Math.min(width, height) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function parseRadius(value: string, reference: number): number {
  const trimmed = value.trim();
  if (!trimmed) return 0;
  const numeric = parseFloat(trimmed);
  if (!Number.isFinite(numeric)) return 0;
  if (trimmed.endsWith('%')) return (reference * numeric) / 100;
  return numeric;
}

export function elementRadius(el: Element, rect: Rect): number {
  const style = window.getComputedStyle(el);
  const topLeft = parseRadius(style.borderTopLeftRadius || '0', rect.w);
  const topRight = parseRadius(style.borderTopRightRadius || '0', rect.w);
  return clamp(Math.max(topLeft, topRight), 0, Math.min(rect.w, rect.h) / 2);
}

/** Cards, panels, dialogs, popups, notifications, buttons, and headers. */
export const EFFECT_SURFACE_SELECTOR = [
  // Cards and panels.
  '.card',
  '.glass-panel',
  '.pz-hero-card',
  '.pz-site-card',
  '.gh-profile-card',
  '.gh-oauth-box',
  '.sync-platform-card',
  '.sync-auto-panel',
  '.repo-tree-box',
  '.welcome-steps-box',
  // Alerts, banners, menus, dialogs, and overlays.
  '.repository-alert',
  '.popup-recovery-card',
  '.confirm-dialog',
  '.whats-new-panel',
  '.repo-dropdown-menu',
  '.repo-active-banner',
  // Popup surfaces and navigation/header elements.
  '.popup-shell',
  '.popup-privacy-shell',
  '.popup-header-wrap',
  '.options-topbar',
  // Suitable primary/secondary buttons and controls.
  '.cta-sync-btn',
  '.btn-full',
  '.logout-btn',
  '.confirm-cancel-btn',
  '.confirm-danger-btn',
  '.theme-segmented',
].join(',');

export const EFFECT_HEADING_SELECTOR = [
  'h1',
  'h2',
  'h3',
  '.welcome-title',
  '.pz-title',
  '.section-title',
  '.settings-section-title',
  '.card-title',
].join(',');
