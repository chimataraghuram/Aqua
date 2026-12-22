import { describe, expect, it, vi } from 'vitest';
import { isSeasonalPopupContext, popupContext, resolvePopupContext } from '../src/shared/popup-context';

describe('popup context', () => {
  const extension = 'chrome-extension://aqua/';

  it.each([
    'https://leetcode.com/problems/two-sum/',
    'https://practice.geeksforgeeks.org/problems/example',
    'https://www.codechef.com/problems/TEST',
    'https://www.hackerrank.com/challenges/example',
  ])('recognizes supported coding sites at %s', url => {
    expect(popupContext(url, extension)).toBe('coding');
  });

  it.each([
    'https://github.com/login/device',
    'https://www.linkedin.com/feed/',
    'https://www.freecodecamp.org/learn/',
    'https://www.w3schools.com/',
    'https://developer.mozilla.org/',
    'chrome://settings/',
    'chrome://bookmarks/',
    'chrome://extensions/',
    'chrome-search://local-ntp/local-ntp.html',
    'edge://newtab/',
    'https://cr.m365copilotapp.svc.cloud.microsoft/chat?PC=BINBAN&surface=ntp',
    'https://chromewebstore.google.com/detail/ihemjdjhpfjjmemggbpdpiajijhaonbi',
    'https://microsoftedge.microsoft.com/addons/detail/example',
    'https://addons.mozilla.org/en-US/firefox/',
    'about:blank',
    'extension://aqua/aqua.html',
    'about:preferences',
    'chrome-extension://aqua/welcome.html',
    'chrome-extension://another-extension/settings.html',
    'moz-extension://aqua/options.html',
    'https://chimataraghuram.github.io/Aqua/uninstall.html',
  ])('allows the dashboard at %s', url => {
    expect(popupContext(url, extension)).toBe('dashboard');
  });

  it.each([
    'https://www.google.com/search?q=dynamic+programming',
    'https://mail.google.com/',
    'https://leetcode.com.example.org/',
    'https://example.org/?url=https://github.com/',
    'https://chimataraghuram.github.io/AnotherProject/',
    'https://cr.m365copilotapp.svc.cloud.microsoft/chat',
  ])('defaults to Privacy Zone at %s', url => {
    expect(popupContext(url, extension)).toBe('privacy');
  });

  it.each([undefined, '', 'invalid URL'])('treats %s as an unavailable address', url => {
    expect(popupContext(url, extension)).toBe('unavailable');
  });

  it('keeps seasonal effects eligible when the browser withholds the active tab URL', () => {
    expect(isSeasonalPopupContext('dashboard')).toBe(true);
    expect(isSeasonalPopupContext('unavailable')).toBe(true);
    expect(isSeasonalPopupContext('coding')).toBe(false);
    expect(isSeasonalPopupContext('privacy')).toBe(false);
    expect(isSeasonalPopupContext(null)).toBe(false);
  });

  it('recognizes Aqua tabs when the URL is withheld, without classifying unrelated unknown tabs', async () => {
    const getContexts = vi.fn(async (filter: { tabIds: number[] }) => filter.tabIds.includes(4) ? [{ tabId: 4 }] : []);
    vi.stubGlobal('chrome', { runtime: { getURL: () => extension, getContexts, ContextType: { TAB: 'TAB' } } });
    try {
      expect(await resolvePopupContext({ id: 4 })).toBe('dashboard');
      expect(await resolvePopupContext({ id: 8 })).toBe('unavailable');
      expect(await resolvePopupContext({ id: 9, url: 'https://www.google.com/' })).toBe('privacy');
      expect(getContexts).toHaveBeenCalledTimes(2);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
