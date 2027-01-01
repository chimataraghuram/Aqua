import { useEffect } from 'react';
import { WINTER_EFFECTS_ENABLED, type WinterVariant } from './config';
import { mountFestivalCorners } from './seasonal/corners';
import { mountSeasonalGreeting } from './seasonal/greeting';
import { useActiveSeasonalTheme } from './seasonal/useSeasonalTheme';
import './WinterEffects.css';

export interface WinterEffectsProps {
  enabled?: boolean;
  /** Keep the seasonal garland while omitting the festival greeting surface. */
  decorationsOnly?: boolean;
  /** Toolbar popups use a slightly lighter density than full-page surfaces. */
  variant?: WinterVariant;
}

/**
 * Minimal, lightweight seasonal layer. Selects at most one bundled theme
 * automatically from the local date/time and mounts only the festive greeting
 * pill and top hanging garland without heavy canvas/particle loops.
 */
export default function WinterEffects({
  enabled = WINTER_EFFECTS_ENABLED,
  decorationsOnly = false,
  variant = 'page',
}: WinterEffectsProps) {
  const activeTheme = useActiveSeasonalTheme(undefined, enabled);

  useEffect(() => {
    if (!enabled || !activeTheme) return undefined;
    if (document.querySelector('[data-aqua-winter-layer]')) return undefined;

    const host = document.createElement('div');
    host.className = 'winter-effects-layer';
    host.dataset.aquaWinterLayer = 'true';
    host.dataset.aquaWinterTheme = activeTheme.id;
    host.dataset.aquaWinterVariant = variant;
    host.setAttribute('aria-hidden', 'true');

    document.body.appendChild(host);

    const greeting = !decorationsOnly && activeTheme.greeting
      ? mountSeasonalGreeting(host, activeTheme, variant)
      : null;
    const corners = mountFestivalCorners(host, activeTheme, variant);
    return () => {
      greeting?.dispose();
      corners.dispose();
      host.remove();
    };
  }, [enabled, decorationsOnly, variant, activeTheme]);

  return null;
}
