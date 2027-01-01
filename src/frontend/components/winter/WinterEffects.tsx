import { useEffect } from 'react';
import { WINTER_EFFECTS_ENABLED, type WinterVariant } from './config';
import { mountFestivalCorners } from './seasonal/corners';
import { mountSeasonalGreeting } from './seasonal/greeting';
import { SEASONAL_RENDERERS } from './seasonal/renderers';
import { useActiveSeasonalTheme } from './seasonal/useSeasonalTheme';
import { mountWaterRipple } from './seasonal/water-ripple';
import './WinterEffects.css';

export interface WinterEffectsProps {
  enabled?: boolean;
  /** Keep the seasonal garland while omitting the festival greeting surface. */
  decorationsOnly?: boolean;
  /** Toolbar popups use a slightly lighter density than full-page surfaces. */
  variant?: WinterVariant;
}

/**
 * Independent, pointer-transparent seasonal layer. The seasonal engine
 * selects at most one bundled theme from the local date/time; when one is
 * active, its preset renderer owns a single canvas for snowfall, dynamic
 * snow accumulation, brushing, and cursor interaction. When no festival
 * theme is active, the shared normal-day water ripple is mounted instead;
 * when the master switch is off, nothing is mounted at all.
 */
export default function WinterEffects({
  enabled = WINTER_EFFECTS_ENABLED,
  decorationsOnly = false,
  variant = 'page',
}: WinterEffectsProps) {
  const activeTheme = useActiveSeasonalTheme(undefined, enabled);

  useEffect(() => {
    if (!enabled) return undefined;
    if (!activeTheme) return mountWaterRipple();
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

    document.body.appendChild(host);

    const greeting = !decorationsOnly && activeTheme.greeting
      ? mountSeasonalGreeting(host, activeTheme, variant)
      : null;
    const corners = mountFestivalCorners(host, activeTheme, variant);
    const dispose = renderer(host, canvas, variant, activeTheme);
    return () => {
      greeting?.dispose();
      corners.dispose();
      dispose();
      host.remove();
    };
  }, [enabled, decorationsOnly, variant, activeTheme]);

  return null;
}
