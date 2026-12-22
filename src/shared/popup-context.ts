const codingHosts = ['leetcode.com', 'geeksforgeeks.org', 'codechef.com', 'hackerrank.com'];
const dashboardHosts = ['github.com', 'linkedin.com', 'freecodecamp.org', 'w3schools.com', 'developer.mozilla.org'];
const storeHosts = ['chromewebstore.google.com', 'addons.mozilla.org', 'addons.opera.com'];
const browserProtocols = [
  'about:', 'chrome:', 'chrome-search:', 'chrome-untrusted:', 'chrome-native:',
  'edge:', 'brave:', 'vivaldi:', 'opera:', 'devtools:', 'resource:',
  'extension:', 'chrome-extension:', 'moz-extension:', 'safari-web-extension:', 'safari-extension:',
];

const matchesHost = (host: string, domains: string[]) =>
  domains.some(domain => host === domain || host.endsWith(`.${domain}`));

export type PopupContext = 'coding' | 'dashboard' | 'privacy' | 'unavailable';

/**
 * Seasonal decorations are allowed on Aqua's operational/browser surfaces.
 * A withheld tab URL is reported as `unavailable`; it is not evidence that
 * the user is on a Privacy Zone page, so keep the popup's local calendar
 * effects available in that state as well.
 */
export function isSeasonalPopupContext(context: PopupContext | null): boolean {
  return context === 'dashboard' || context === 'unavailable';
}

export async function resolvePopupContext(tab?: Pick<chrome.tabs.Tab, 'id' | 'url'>): Promise<PopupContext> {
  const context = popupContext(tab?.url, chrome.runtime.getURL('/'));
  if (context !== 'unavailable' || tab?.id == null || !chrome.runtime.getContexts) return context;
  // Only Aqua's own documents can be recovered through extension contexts.
  const ownTabs = await chrome.runtime.getContexts({ contextTypes: ['TAB' as chrome.runtime.ContextType], tabIds: [tab.id] })
    .catch(() => []);
  return ownTabs.length ? 'dashboard' : 'unavailable';
}

export function popupContext(rawUrl?: string, extensionBase?: string): PopupContext {
  if (!rawUrl) return 'unavailable';
  try {
    const url = new URL(rawUrl);
    if (extensionBase && url.href.startsWith(extensionBase)) return 'dashboard';
    if (browserProtocols.includes(url.protocol)) return 'dashboard';
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      if (url.protocol === 'https:' && (storeHosts.includes(url.hostname) ||
          (url.hostname === 'microsoftedge.microsoft.com' && /^\/addons(?:\/|$)/.test(url.pathname)) ||
          (url.hostname === 'chrome.google.com' && /^\/webstore(?:\/|$)/.test(url.pathname)))) return 'dashboard';
      if (url.origin === 'https://cr.m365copilotapp.svc.cloud.microsoft' &&
          url.pathname === '/chat' && url.searchParams.get('surface') === 'ntp' &&
          url.searchParams.get('PC') === 'BINBAN') return 'dashboard';
      if (matchesHost(url.hostname, codingHosts)) return 'coding';
      if (matchesHost(url.hostname, dashboardHosts)) return 'dashboard';
      if (url.origin === 'https://chimataraghuram.github.io' &&
          (url.pathname === '/Aqua' || url.pathname.startsWith('/Aqua/'))) return 'dashboard';
    }
  } catch {
    return 'unavailable';
  }
  return 'privacy';
}
