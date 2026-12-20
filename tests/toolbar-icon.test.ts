import { afterEach, describe, expect, it, vi } from 'vitest';
import { setToolbarIcon } from '../src/shared/toolbar-icon';

describe('toolbar icon state', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ['privacy', 'https://www.google.com/search?q=aqua'],
    ['dashboard', 'chrome://settings/'],
    ['dashboard', 'edge://newtab/'],
    ['unavailable', undefined],
  ] as const)('uses grey Aqua art for %s pages', async (context, url) => {
    const setIcon = vi.fn();
    vi.stubGlobal('chrome', { action: { setIcon, setBadgeText: vi.fn(), setTitle: vi.fn() } });
    await setToolbarIcon(7, context, url);
    expect(setIcon).toHaveBeenCalledWith({
      tabId: 7,
      path: { 16: 'assets/icons/icon16-privacy.png', 32: 'assets/icons/icon32-privacy.png', 48: 'assets/icons/icon48-privacy.png' },
    });
  });

  it('keeps the coloured art on supported coding pages', async () => {
    const setIcon = vi.fn();
    vi.stubGlobal('chrome', { action: { setIcon, setBadgeText: vi.fn(), setTitle: vi.fn() } });
    await setToolbarIcon(7, 'coding', 'https://leetcode.com/problems/two-sum/');
    expect(setIcon).toHaveBeenCalledWith({
      tabId: 7,
      path: { 16: 'assets/icons/icon16.png', 32: 'assets/icons/icon32.png', 48: 'assets/icons/icon48.png' },
    });
  });
});
