import { useEffect, useState } from 'react';
import {
  createSeasonalThemeMonitor,
  resolveActiveSeasonalEvent,
} from './engine';
import { BUILT_IN_SEASONAL_EVENTS } from './registry';
import type { SeasonalEvent } from './types';

/**
 * Returns the currently active bundled seasonal theme, or null when Aqua
 * should use its original appearance. Eligibility is checked on mount, on
 * visibility/focus/page-show changes, at local midnight, and at scheduled
 * event boundaries while the interface stays open. When disabled it does not
 * start timers or listeners.
 */
export function useActiveSeasonalTheme(
  registry: readonly SeasonalEvent[] = BUILT_IN_SEASONAL_EVENTS,
  enabled = true,
): SeasonalEvent | null {
  const [activeTheme, setActiveTheme] = useState<SeasonalEvent | null>(() => {
    if (!enabled) return null;
    return resolveActiveSeasonalEvent(registry, new Date());
  });

  useEffect(() => {
    if (!enabled) {
      setActiveTheme(null);
      return undefined;
    }

    let disposed = false;
    const applyTheme = (theme: SeasonalEvent | null) => {
      if (disposed) return;
      setActiveTheme((previous) => {
        if ((previous?.id ?? null) === (theme?.id ?? null)) return previous;
        return theme;
      });
    };

    const monitor = createSeasonalThemeMonitor({
      registry,
      onThemeChange: (theme) => {
        applyTheme(theme);
      },
    });
    monitor.start();

    const onVisibilityChange = () => {
      if (!document.hidden) monitor.refresh();
    };
    const onFocus = () => monitor.refresh();
    const onPageShow = () => monitor.refresh();

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onFocus);
    window.addEventListener('pageshow', onPageShow);

    return () => {
      disposed = true;
      monitor.dispose();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [registry, enabled]);

  return enabled ? activeTheme : null;
}
