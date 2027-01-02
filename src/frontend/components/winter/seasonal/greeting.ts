import type { WinterVariant } from '../config';
import { getNewYearTargetYear } from './engine';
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
    if (logo.closest('footer')) continue;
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
 * Mount the festival greeting pill directly above the Aqua logo in normal
 * document flow.
 *
 * The pill is inserted as the first child of the logo's branding container
 * (which uses a vertical flex layout) so the browser's own layout engine keeps
 * it horizontally centered directly above the logo during scrolling, resizing,
 * zooming, tab switching, and light/dark theme changes — with zero
 * viewport-relative coordinates, pixel offsets, or padding mutations.
 */
export function mountSeasonalGreeting(
  _host: HTMLDivElement,
  event: SeasonalEvent,
  variant: WinterVariant,
): SeasonalGreetingHandle | null {
  const rawText = event.greeting?.trim();
  if (!rawText) return null;
  const text =
    event.festival === 'new-year'
      ? `🎉 Happy New Year ${getNewYearTargetYear(new Date())} 🎆`
      : rawText;

  const pill = document.createElement('div');
  pill.className = 'seasonal-greeting-pill';
  if (event.festival === 'christmas') pill.classList.add('christmas-greeting');
  pill.dataset.aquaSeasonalGreeting = 'true';
  if (event.festival) pill.dataset.festival = event.festival;
  pill.dataset.variant = variant;
  pill.setAttribute('aria-hidden', 'true');
  pill.textContent = text;

  let disposed = false;
  let brandContainer: HTMLElement | null = null;
  let logoEl: HTMLImageElement | null = null;
  let previousDisplay = '';
  let previousFlexDirection = '';
  let previousAlignItems = '';
  let previousJustifyContent = '';
  let previousGap = '';
  let mutatedContainer = false;

  const restoreContainer = () => {
    if (brandContainer && mutatedContainer) {
      brandContainer.style.display = previousDisplay;
      brandContainer.style.flexDirection = previousFlexDirection;
      brandContainer.style.alignItems = previousAlignItems;
      brandContainer.style.justifyContent = previousJustifyContent;
      brandContainer.style.gap = previousGap;
      delete brandContainer.dataset.aquaGreetingContainer;
    }
    brandContainer = null;
    logoEl = null;
    mutatedContainer = false;
  };

  const attachToLogo = (logo: HTMLImageElement) => {
    // Prefer the dedicated branding container if present; otherwise use the
    // immediate parent of the logo (skipping inline <h1> so the pill sits cleanly
    // inside the branding flex column).
    const dedicated =
      logo.closest<HTMLElement>('.aqua-topbar-brand') ??
      logo.closest<HTMLElement>('.popup-brand') ??
      logo.closest<HTMLElement>('.popup-header-brand') ??
      logo.closest<HTMLElement>('.welcome-brand') ??
      logo.closest<HTMLElement>('.uninstall-brand');

    const container =
      dedicated ??
      (logo.parentElement?.tagName === 'H1' && logo.parentElement.parentElement
        ? logo.parentElement.parentElement
        : logo.parentElement);

    if (!container || container === document.body || container === document.documentElement) {
      return;
    }

    if (brandContainer === container && pill.parentElement === container) {
      return;
    }

    restoreContainer();
    brandContainer = container;
    logoEl = logo;

    previousDisplay = container.style.display;
    previousFlexDirection = container.style.flexDirection;
    previousAlignItems = container.style.alignItems;
    previousJustifyContent = container.style.justifyContent;
    previousGap = container.style.gap;
    mutatedContainer = true;

    container.dataset.aquaGreetingContainer = 'true';
    mutatedContainer = true;

    // The compact popup onboarding logo plate has a fixed height and must not
    // grow, otherwise its flex column squeezes the greeting pill. Anchor the
    // pill just above the plate in the same layout tree instead of changing
    // the plate's own box.
    if (container.classList.contains('welcome-logo-plate')) {
      pill.dataset.placement = 'stacked';
      pill.style.position = 'absolute';
      pill.style.left = '50%';
      pill.style.bottom = 'calc(100% + 2px)';
      pill.style.transform = 'translateX(-50%)';
      pill.style.maxWidth = 'calc(100vw - 16px)';
      container.insertBefore(pill, logo);
      return;
    }

    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.alignItems = 'center';
    container.style.justifyContent = 'center';
    container.style.gap = variant === 'popup' ? '2px' : '4px';

    // Always place the pill directly above the logo element (or its <h1>).
    const beforeNode =
      logo.parentElement && logo.parentElement !== container && container.contains(logo.parentElement)
        ? logo.parentElement
        : logo;
    container.insertBefore(pill, beforeNode);
  };

  const ensureAttached = () => {
    if (disposed) return;
    if (logoEl && logoEl.isConnected && pill.isConnected && pill.parentElement === brandContainer) {
      return;
    }
    const logo = findAquaLogo();
    if (!logo) return;
    attachToLogo(logo);
  };

  ensureAttached();

  const mutationObserver = new MutationObserver((records) => {
    if (disposed) return;
    if (logoEl && logoEl.isConnected && pill.isConnected && pill.parentElement === brandContainer) {
      return;
    }
    for (const record of records) {
      if (record.target === pill || pill.contains(record.target)) continue;
      ensureAttached();
      break;
    }
  });
  mutationObserver.observe(document.body, { childList: true, subtree: true });

  return {
    element: pill,
    dispose() {
      if (disposed) return;
      disposed = true;
      mutationObserver.disconnect();
      pill.remove();
      restoreContainer();
    },
  };
}
