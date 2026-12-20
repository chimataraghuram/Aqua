import { useEffect } from 'react';
import { WINTER_EFFECTS_ENABLED, type WinterVariant } from './config';
import { SEASONAL_RENDERERS } from './seasonal/renderers';
import { useActiveSeasonalTheme } from './seasonal/useSeasonalTheme';
import './WinterEffects.css';

export interface WinterEffectsProps {
  enabled?: boolean;
  /** Toolbar popups use a slightly lighter density than full-page surfaces. */
  variant?: WinterVariant;
}

/**
 * Independent, pointer-transparent seasonal layer. The seasonal engine
 * selects at most one bundled theme from the local date/time; when one is
 * active, its preset renderer owns a single canvas for snowfall, dynamic
 * snow accumulation, brushing, and cursor interaction. When no theme is
 * eligible, or the master switch is off, nothing is mounted at all.
 */
export default function WinterEffects({
  enabled = WINTER_EFFECTS_ENABLED,
  variant = 'page',
}: WinterEffectsProps) {
  const activeTheme = useActiveSeasonalTheme(undefined, enabled);

  useEffect(() => {
    if (!enabled || !activeTheme) return undefined;
    const renderer = SEASONAL_RENDERERS[activeTheme.effect.preset];
    if (!renderer) return undefined;
    if (document.querySelector('[data-aqua-winter-layer]')) return undefined;

    const host = document.createElement('div');
    host.className = 'winter-effects-layer';
    host.dataset.aquaWinterLayer = 'true';
    host.dataset.aquaWinterTheme = activeTheme.id;
    host.dataset.aquaWinterVariant = variant;
    host.setAttribute('aria-hidden', 'true');

    const canvas = document.createElement('canvas');
    canvas.className = 'winter-snow-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);

    if (activeTheme.id === 'christmas-winter-2026') {
      const greeting = document.createElement('div');
      greeting.className = 'christmas-greeting';
      greeting.setAttribute('aria-hidden', 'true');
      greeting.textContent = '🎄 Merry Christmas 🎄';
      host.appendChild(greeting);
      if (variant === 'page') {
        const placeGreeting = () => {
          const logo = document.querySelector('img[alt="Aqua"]');
          if (!logo) return;
          const rect = logo.getBoundingClientRect();
          greeting.style.top = `${Math.max(8, rect.top - greeting.offsetHeight - 8)}px`;
        };
        requestAnimationFrame(placeGreeting);
        window.addEventListener('resize', placeGreeting);
        const stop = () => window.removeEventListener('resize', placeGreeting);
        (host as HTMLDivElement & { __aquaDisposeGreeting?: () => void }).__aquaDisposeGreeting = stop;
      }
    }

    document.body.appendChild(host);

    const dispose = renderer(host, canvas, variant, activeTheme);
    return () => {
      (host as HTMLDivElement & { __aquaDisposeGreeting?: () => void }).__aquaDisposeGreeting?.();
      dispose();
      host.remove();
    };
  }, [enabled, variant, activeTheme]);

  return null;
}
