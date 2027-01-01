export const WATER_RIPPLE_DIAMETER_PX = 168;
export const WATER_RIPPLE_DURATION_MS = 860;
export const WATER_RIPPLE_SECONDARY_DELAY_MS = 85;
export const WATER_RIPPLE_CLEANUP_MS =
  WATER_RIPPLE_DURATION_MS + WATER_RIPPLE_SECONDARY_DELAY_MS * 2 + 80;
export const WATER_RIPPLE_MAX_INSTANCES = 6;

/**
 * Interactions that should never show the normal-day decorative ripple:
 * editable fields, sensitive/destructive controls, recovery and privacy
 * surfaces, and explicitly excluded festival targets.
 */
const EXCLUDED_RIPPLE_SELECTOR = [
  'input',
  'textarea',
  'select',
  'option',
  '[contenteditable]',
  '[role="textbox"]',
  '[role="combobox"]',
  '[role="searchbox"]',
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
  '[role="alertdialog"]',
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
  '.aqua-share-privacy-panel',
  '.sensitive',
  '[data-sensitive]',
  '.secret',
  '[data-secret]',
  '.danger',
  '.bad',
  '[data-destructive]',
  '[data-recovery]',
  'button:disabled',
  '[disabled]',
  '[aria-disabled="true"]',
].join(',');

const EXCLUDED_RIPPLE_LABEL =
  /\b(log\s*out|logout|disconnect|delete|remove|destroy|clear\s+pending|authorize|sign\s*in|sign\s*out|connect\s+(?:with\s+)?github|switch\s+github|retry|reset|revoke|uninstall)\b/i;

export interface WaterRippleEligibilityInput {
  detail?: number;
  button?: number;
  selectionText?: string;
}

/**
 * Decide whether a click is safe for the normal-day decorative water ripple.
 * Keyboard activation (detail 0), non-primary buttons, selected text and
 * sensitive/destructive targets are excluded without changing their behaviour.
 */
export function isWaterRippleEligible(
  target: EventTarget | null,
  input: WaterRippleEligibilityInput = {},
): boolean {
  const { detail = 1, button = 0, selectionText = '' } = input;
  if (detail === 0 || button !== 0) return false;
  if (selectionText.trim().length > 0) return false;
  if (typeof Element === 'undefined' || !(target instanceof Element)) return false;
  if (target.closest(EXCLUDED_RIPPLE_SELECTOR)) return false;

  const action = target.closest(
    'button, a, [role="button"], [role="link"], summary, [data-destructive]',
  );
  if (action) {
    if (action.matches(':disabled, [disabled], [aria-disabled="true"]')) return false;
    const label = (
      action.getAttribute('aria-label') ??
      action.getAttribute('title') ??
      action.textContent ??
      ''
    ).trim();
    if (EXCLUDED_RIPPLE_LABEL.test(label)) return false;
  }
  return true;
}

function prefersReducedMotion(): boolean {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

interface SharedRippleController {
  refs: number;
  dispose: () => void;
}

/**
 * One listener per document, even if two surfaces mount the seasonal layer
 * concurrently (for example while a modal is being opened or an app swaps
 * verification states). Cleanup is reference counted so the listener stays
 * alive until the last mounted surface unmounts.
 */
const rippleControllers = new WeakMap<Document, SharedRippleController>();

function createRippleController(): () => void {
  const doc = document;
  const win = window;
  const activeRipples = new Map<HTMLElement, number>();
  let disposed = false;

  const removeRipple = (ripple: HTMLElement) => {
    const timer = activeRipples.get(ripple);
    if (timer !== undefined) win.clearTimeout(timer);
    activeRipples.delete(ripple);
    ripple.remove();
  };

  const onClick = (event: MouseEvent) => {
    if (disposed || prefersReducedMotion()) return;
    if (!isWaterRippleEligible(event.target, {
      detail: event.detail,
      button: event.button,
      selectionText: win.getSelection?.()?.toString() ?? '',
    })) return;

    const host = doc.body ?? doc.documentElement;
    if (!host) return;

    while (activeRipples.size >= WATER_RIPPLE_MAX_INSTANCES) {
      const oldest = activeRipples.keys().next().value as HTMLElement | undefined;
      if (!oldest) break;
      removeRipple(oldest);
    }

    const ripple = doc.createElement('span');
    ripple.className = 'aqua-water-ripple';
    ripple.setAttribute('aria-hidden', 'true');
    ripple.style.setProperty('--aqua-ripple-x', `${event.clientX}px`);
    ripple.style.setProperty('--aqua-ripple-y', `${event.clientY}px`);
    ripple.style.setProperty('--aqua-ripple-size', `${WATER_RIPPLE_DIAMETER_PX}px`);
    ripple.style.setProperty('--aqua-ripple-duration', `${WATER_RIPPLE_DURATION_MS}ms`);
    ripple.style.setProperty('--aqua-ripple-delay', `${WATER_RIPPLE_SECONDARY_DELAY_MS}ms`);

    const core = doc.createElement('span');
    core.className = 'aqua-water-ripple-core';
    core.setAttribute('aria-hidden', 'true');

    const primaryRing = doc.createElement('span');
    primaryRing.className = 'aqua-water-ripple-ring';
    primaryRing.setAttribute('aria-hidden', 'true');

    const secondaryRing = doc.createElement('span');
    secondaryRing.className = 'aqua-water-ripple-ring is-secondary';
    secondaryRing.setAttribute('aria-hidden', 'true');

    const tertiaryRing = doc.createElement('span');
    tertiaryRing.className = 'aqua-water-ripple-ring is-tertiary';
    tertiaryRing.setAttribute('aria-hidden', 'true');

    ripple.appendChild(core);
    ripple.appendChild(primaryRing);
    ripple.appendChild(secondaryRing);
    ripple.appendChild(tertiaryRing);
    host.appendChild(ripple);

    const timer = win.setTimeout(() => removeRipple(ripple), WATER_RIPPLE_CLEANUP_MS);
    activeRipples.set(ripple, timer);
  };

  doc.addEventListener('click', onClick, { capture: true, passive: true });
  return () => {
    disposed = true;
    doc.removeEventListener('click', onClick, true);
    for (const [ripple, timer] of activeRipples) {
      win.clearTimeout(timer);
      ripple.remove();
    }
    activeRipples.clear();
  };
}

/**
 * Lightweight normal-day Aqua water ripple: two subtle expanding rings that
 * originate at the pointer click. Mounted only when no festival theme is
 * active and removed automatically when the festival theme takes over.
 */
export function mountWaterRipple(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};
  if (prefersReducedMotion()) return () => {};

  let shared = rippleControllers.get(document);
  if (!shared) {
    shared = { refs: 0, dispose: createRippleController() };
    rippleControllers.set(document, shared);
  }
  const controller = shared;
  controller.refs += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    controller.refs -= 1;
    if (controller.refs > 0) return;
    controller.dispose();
    if (rippleControllers.get(document) === controller) {
      rippleControllers.delete(document);
    }
  };
}
