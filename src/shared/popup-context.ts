const codingHosts = ['leetcode.com', 'geeksforgeeks.org', 'codechef.com', 'hackerrank.com'];
const dashboardHosts = ['github.com', 'linkedin.com', 'freecodecamp.org', 'w3schools.com', 'developer.mozilla.org'];
const browserProtocols = [
  'about:', 'chrome:', 'chrome-search:', 'chrome-untrusted:', 'chrome-native:',
  'edge:', 'brave:', 'vivaldi:', 'opera:', 'devtools:', 'resource:',
  'chrome-extension:', 'moz-extension:', 'safari-web-extension:', 'safari-extension:',
];

const matchesHost = (host: string, domains: string[]) =>
  domains.some(domain => host === domain || host.endsWith(`.${domain}`));

export type PopupContext = 'coding' | 'dashboard' | 'privacy' | 'unavailable';

export function popupContext(rawUrl?: string, extensionBase?: string): PopupContext {
  if (!rawUrl) return 'unavailable';
  try {
    const url = new URL(rawUrl);
    if (extensionBase && url.href.startsWith(extensionBase)) return 'dashboard';
    if (browserProtocols.includes(url.protocol)) return 'dashboard';
    if (url.protocol === 'https:' || url.protocol === 'http:') {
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
