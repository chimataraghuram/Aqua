import type { WinterVariant } from '../config';
import type { SeasonalEvent } from './types';

export interface SeasonalGreetingHandle {
  element: HTMLDivElement;
  dispose: () => void;
}

function findAquaLogo(): HTMLImageElement | null {
  const logos = Array.from(document.querySelectorAll<HTMLImageElement>('img[alt="Aqua"]'));
  for (const logo of logos) {
    if (!logo.isConnected) continue;
    if (logo.closest('main.popup-privacy-shell')) continue;
    const rect = logo.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8) continue;
    const style = window.getComputedStyle(logo);
    if (style.display === 'none' || style.visibility === 'hidden') continue;
    const opacity = parseFloat(style.opacity);
    if (Number.isFinite(opacity) && opacity <= 0.01) continue;
    return logo;
  }
  return null;
}

/**
 * Mount the festival greeting pill directly above the Aqua logo.
 *
 * The pill lives inside the logo's own container in the normal layout tree so
 * it scrolls naturally with the logo (never viewport-fixed). Its offset is
 * measured against the logo rect so it stays centered even when the container
 * is wider than the logo. Position is recomputed on resize/zoom or DOM swaps,
 * and all inline mutations to the anchor are restored on cleanup.
 */
export function mountSeasonalGreeting(
  host: HTMLDivElement,
  event: SeasonalEvent,
  variant: WinterVariant,
): SeasonalGreetingHandle | null {
  const text = event.greeting?.trim();
  if (!text) return null;

  const pill = document.createElement('div');
  pill.className = 'seasonal-greeting-pill';
  if (event.festival === 'christmas') pill.classList.add('christmas-greeting');
  pill.dataset.aquaSeasonalGreeting = 'true';
  if (event.festival) pill.dataset.festival = event.festival;
  pill.dataset.variant = variant;
  pill.setAttribute('aria-hidden', 'true');
  pill.textContent = text;
  pill.style.visibility = 'hidden';
  host.appendChild(pill);

  let disposed = false;
  let anchor: HTMLElement | null = null;
  let logoEl: HTMLImageElement | null = null;
  let previousAnchorPosition: string | null = null;
  let changedAnchorPosition = false;
  let previousAnchorPaddingTop: string | null = null;
  let changedAnchorPadding = false;
  let anchorPaddingBase = 0;
  let appliedPaddingExtra = 0;
  let frameId = 0;
  let resizeObserver: ResizeObserver | null = null;

  const restoreAnchor = () => {
    if (anchor) {
      if (changedAnchorPosition && previousAnchorPosition !== null) {
        anchor.style.position = previousAnchorPosition;
      }
      if (changedAnchorPadding && previousAnchorPaddingTop !== null) {
        anchor.style.paddingTop = previousAnchorPaddingTop;
      }
    }
    anchor = null;
    logoEl = null;
    previousAnchorPosition = null;
    changedAnchorPosition = false;
    previousAnchorPaddingTop = null;
    changedAnchorPadding = false;
    anchorPaddingBase = 0;
    appliedPaddingExtra = 0;
    resizeObserver?.disconnect();
    resizeObserver = null;
  };

  const applyAnchor = (logo: HTMLImageElement) => {
    const parent = logo.parentElement;
    if (!parent || parent === document.body || parent === document.documentElement) {
      // No usable container: fall back to the overlay host but keep the pill
      // inside the layout tree of the page rather than viewport-fixed.
      if (pill.parentElement !== host) host.appendChild(pill);
      logoEl = logo;
      return;
    }
    restoreAnchor();
    anchor = parent;
    logoEl = logo;
    previousAnchorPosition = anchor.style.position;
    if (window.getComputedStyle(anchor).position === 'static') {
      anchor.style.position = 'relative';
      changedAnchorPosition = true;
    }
    previousAnchorPaddingTop = anchor.style.paddingTop;
    anchorPaddingBase = parseFloat(window.getComputedStyle(anchor).paddingTop) || 0;
    anchor.appendChild(pill);
    if (typeof ResizeObserver === 'function') {
      resizeObserver = new ResizeObserver(() => schedulePosition());
      resizeObserver.observe(anchor);
      resizeObserver.observe(logo);
    }
  };

  const ensureAttached = () => {
    if (disposed) return;
    if (logoEl && logoEl.isConnected && pill.isConnected && pill.parentElement === anchor) {
      return;
    }
    const logo = findAquaLogo();
    if (!logo) return;
    applyAnchor(logo);
  };

  const OBSTACLE_SELECTOR = [
    'button',
    'a',
    'input',
    'select',
    'textarea',
    'label',
    'img',
    'h1',
    'h2',
    'h3',
    'h4',
    'p',
    '[role="button"]',
    '[role="status"]',
    '[role="link"]',
    '[contenteditable="true"]',
  ].join(',');

  /**
   * Find the lowest overlapping control/text bottom edge for a candidate pill
   * rect. Geometry is used instead of viewport hit-testing so the result stays
   * stable while the page is scrolled or the logo is temporarily off-screen.
   */
  const findCollisionBottom = (
    left: number,
    top: number,
    width: number,
    height: number,
  ): number | null => {
    const right = left + width;
    const bottom = top + height;
    let collisionBottom: number | null = null;
    let elements: Element[];
    try {
      elements = Array.from(document.querySelectorAll(OBSTACLE_SELECTOR));
    } catch {
      return null;
    }
    for (const el of elements) {
      if (pill.contains(el) || anchor?.contains(el) || el.contains(pill)) continue;
      if (anchor && el.contains(anchor)) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;
      if (rect.right <= left + 1 || rect.left >= right - 1) continue;
      if (rect.bottom <= top + 1 || rect.top >= bottom - 1) continue;
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') {
        continue;
      }
      const opacity = parseFloat(style.opacity);
      if (Number.isFinite(opacity) && opacity <= 0.01) continue;
      const nextBottom = rect.bottom + 4;
      if (collisionBottom === null || nextBottom > collisionBottom) collisionBottom = nextBottom;
    }
    return collisionBottom;
  };

  const setAnchorPaddingExtra = (extra: number) => {
    const next = Math.max(0, extra);
    if (next === appliedPaddingExtra) return;
    appliedPaddingExtra = next;
    if (!anchor) return;
    if (next > 0) {
      anchor.style.paddingTop = `${anchorPaddingBase + next}px`;
      changedAnchorPadding = true;
    } else {
      anchor.style.paddingTop = previousAnchorPaddingTop ?? '';
      changedAnchorPadding = false;
    }
  };

  const position = () => {
    frameId = 0;
    if (disposed) return;
    ensureAttached();
    if (!logoEl || !logoEl.isConnected) return;
    if (!anchor) {
      // Fallback: centered near the top of the page host.
      const hostRect = host.getBoundingClientRect();
      const originX = hostRect.left;
      const originY = hostRect.top;
      const width = pill.offsetWidth;
      const height = pill.offsetHeight;
      const left = Math.max(8, Math.min(window.innerWidth - width - 8, window.innerWidth / 2 - width / 2)) - originX;
      pill.style.left = `${Math.round(left)}px`;
      pill.style.top = `${Math.round(4 - originY)}px`;
      pill.style.visibility = 'visible';
      return;
    }
    const logo = logoEl;
    const container = anchor;

    const readGeometry = () => {
      const logoRect = logo.getBoundingClientRect();
      const anchorRect = container.getBoundingClientRect();
      return {
        logoRect,
        originX: anchorRect.left + container.clientLeft,
        originY: anchorRect.top + container.clientTop,
        anchorWidth: anchorRect.width,
      };
    };

    let geometry = readGeometry();
    if (geometry.logoRect.width <= 0 || geometry.anchorWidth <= 0) return;

    let pillWidth = pill.offsetWidth;
    const pillHeight = pill.offsetHeight;
    if (pillWidth <= 0 || pillHeight <= 0) return;

    const gap = variant === 'popup' ? 6 : 8;
    const availableWidth = window.innerWidth - 16;
    if (pillWidth > availableWidth) {
      pillWidth = Math.max(40, availableWidth);
    }
    const computeLeft = () => {
      const raw =
        geometry.logoRect.left +
        geometry.logoRect.width / 2 -
        geometry.originX -
        pillWidth / 2;
      const minLeft = 8 - geometry.originX;
      const maxLeft = window.innerWidth - 8 - pillWidth - geometry.originX;
      const clamped = maxLeft >= minLeft ? Math.max(minLeft, Math.min(maxLeft, raw)) : raw;
      return Math.round(clamped);
    };

    let left = computeLeft();
    // Undo any dynamically reserved anchor padding so the collision test below
    // always evaluates the same baseline placement on mount, resize, and scroll.
    const topWithoutExtra =
      geometry.logoRect.top - geometry.originY - pillHeight - gap - appliedPaddingExtra;
    const isPopupHeader = variant === 'popup' && container.classList.contains('popup-header-wrap');
    let desiredExtra = 0;
    if (isPopupHeader) {
      const targetTop = 4;
      desiredExtra = Math.max(
        desiredExtra,
        Math.ceil(targetTop - geometry.originY - topWithoutExtra),
      );
    }
    // Keep the greeting in a dedicated slot above the logo when that baseline
    // position would cover another control or text line (e.g. stacked mobile
    // headers and compact pages where a theme switch sits near the logo).
    const collisionBottom = findCollisionBottom(
      geometry.originX + left,
      geometry.originY + topWithoutExtra,
      pillWidth,
      pillHeight,
    );
    if (collisionBottom !== null) {
      const minimumTop = Math.max(geometry.originY + 2, collisionBottom);
      desiredExtra = Math.max(
        desiredExtra,
        Math.ceil(minimumTop - geometry.originY - topWithoutExtra),
      );
    }
    desiredExtra = Math.max(0, desiredExtra);
    const previousExtra = appliedPaddingExtra;
    setAnchorPaddingExtra(desiredExtra);
    if (appliedPaddingExtra !== previousExtra) {
      geometry = readGeometry();
      left = computeLeft();
    }

    let top = geometry.logoRect.top - geometry.originY - pillHeight - gap;
    if (top + geometry.originY < 4) {
      // Keep the pill on-screen if a page layout places the logo very high.
      top = 4 - geometry.originY;
    }
    pill.style.left = `${Math.round(left)}px`;
    pill.style.top = `${Math.round(top)}px`;
    pill.style.visibility = 'visible';
  };

  const schedulePosition = () => {
    if (disposed || frameId) return;
    frameId = window.requestAnimationFrame(position);
  };

  const mutationObserver = new MutationObserver((records) => {
    if (disposed) return;
    // Ignore our own pill insertion and unrelated canvas overlay nodes.
    let relevant = false;
    for (const record of records) {
      if (record.target === pill || pill.contains(record.target)) continue;
      if (record.target === host || host.contains(record.target)) continue;
      const nodes = [...Array.from(record.addedNodes), ...Array.from(record.removedNodes)];
      if (nodes.length > 0 && nodes.every((node) => {
        if (node === pill) return true;
        if (node === host) return true;
        if (node instanceof HTMLElement && node.classList.contains('winter-snow-cap')) return true;
        return false;
      })) continue;
      relevant = true;
      break;
    }
    if (!relevant) return;
    if (logoEl && logoEl.isConnected && pill.isConnected && pill.parentElement === anchor) return;
    schedulePosition();
  });
  mutationObserver.observe(document.body, { childList: true, subtree: true });

  const onResize = () => schedulePosition();
  const onVisibility = () => {
    if (!document.hidden) schedulePosition();
  };
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);

  // Measure once after mounting so the pill never flashes at a stale position.
  position();
  schedulePosition();

  return {
    element: pill,
    dispose() {
      if (disposed) return;
      disposed = true;
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
      mutationObserver.disconnect();
      resizeObserver?.disconnect();
      resizeObserver = null;
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      restoreAnchor();
      pill.remove();
    },
  };
}
