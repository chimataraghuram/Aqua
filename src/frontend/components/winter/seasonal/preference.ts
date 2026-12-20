/**
 * Shared, dependency-free reader/writer for the "Seasonal Themes" preference.
 *
 * Extension pages keep the canonical value in chrome.storage.local settings.
 * The same value is mirrored to localStorage so standalone pages (such as the
 * uninstall page) can respect the preference without requiring extension APIs.
 * If neither source has a saved value, decorations default to enabled.
 */

export const SEASONAL_THEMES_STORAGE_KEY = 'aqua_seasonal_themes';
export const SEASONAL_THEMES_CHANGE_EVENT = 'aqua:seasonal-themes-change';

export function readSeasonalThemesLocal(): boolean {
  try {
    const saved = window.localStorage.getItem(SEASONAL_THEMES_STORAGE_KEY);
    if (saved === 'off' || saved === 'false' || saved === '0') return false;
    if (saved === 'on' || saved === 'true' || saved === '1') return true;
  } catch {
    // Storage may be unavailable in restricted contexts; default to enabled.
  }
  return true;
}

export function writeSeasonalThemesLocal(enabled: boolean, notify = true): void {
  try {
    window.localStorage.setItem(SEASONAL_THEMES_STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    // Ignore storage access errors.
  }
  if (notify && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(
        new CustomEvent(SEASONAL_THEMES_CHANGE_EVENT, { detail: { enabled } }),
      );
    } catch {
      // CustomEvent is unavailable only in very old environments.
    }
  }
}

interface ChromeStorageArea {
  local?: {
    get?: (keys: string | string[] | null, callback: (items: Record<string, unknown>) => void) => void;
  };
  onChanged?: {
    addListener?: (listener: (changes: Record<string, { newValue?: unknown }>, area: string) => void) => void;
    removeListener?: (listener: (changes: Record<string, { newValue?: unknown }>, area: string) => void) => void;
  };
}

function chromeStorage(): ChromeStorageArea | null {
  try {
    const api = (globalThis as unknown as { chrome?: { storage?: ChromeStorageArea } }).chrome;
    if (api?.storage?.local?.get) return api.storage;
  } catch {
    // Ignore inaccessible extension APIs.
  }
  return null;
}

/** Read the canonical extension setting, falling back to the local mirror. */
export function readSeasonalThemesPreference(): Promise<boolean> {
  const storage = chromeStorage();
  if (!storage?.local?.get) return Promise.resolve(readSeasonalThemesLocal());
  return new Promise((resolve) => {
    try {
      storage.local!.get!('settings', (items) => {
        const settings = items?.settings as { seasonalThemes?: unknown } | undefined;
        if (typeof settings?.seasonalThemes === 'boolean') {
          resolve(settings.seasonalThemes);
          return;
        }
        resolve(readSeasonalThemesLocal());
      });
    } catch {
      resolve(readSeasonalThemesLocal());
    }
  });
}

/** Subscribe to preference changes from extension storage, local mirror, or app events. */
export function subscribeSeasonalThemesPreference(
  listener: (enabled: boolean) => void,
): () => void {
  const storage = chromeStorage();
  const onChromeChanged = (
    changes: Record<string, { newValue?: unknown }>,
    area: string,
  ) => {
    if (area !== 'local' || !changes.settings) return;
    const settings = changes.settings.newValue as { seasonalThemes?: unknown } | undefined;
    if (typeof settings?.seasonalThemes === 'boolean') {
      listener(settings.seasonalThemes);
    } else if (settings === undefined) {
      listener(readSeasonalThemesLocal());
    }
  };
  const onCustom = (event: Event) => {
    const detail = (event as CustomEvent<{ enabled?: unknown }>).detail;
    if (typeof detail?.enabled === 'boolean') listener(detail.enabled);
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key !== SEASONAL_THEMES_STORAGE_KEY) return;
    listener(readSeasonalThemesLocal());
  };
  try {
    storage?.onChanged?.addListener?.(onChromeChanged);
  } catch {
    // Ignore extension storage errors.
  }
  window.addEventListener(SEASONAL_THEMES_CHANGE_EVENT, onCustom);
  window.addEventListener('storage', onStorage);
  return () => {
    try {
      storage?.onChanged?.removeListener?.(onChromeChanged);
    } catch {
      // Ignore extension storage errors.
    }
    window.removeEventListener(SEASONAL_THEMES_CHANGE_EVENT, onCustom);
    window.removeEventListener('storage', onStorage);
  };
}
