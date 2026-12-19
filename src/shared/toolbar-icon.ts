import type { PopupContext } from './popup-context';

export async function setToolbarIcon(tabId: number, context: PopupContext) {
  const suffix = context === 'privacy' || context === 'unavailable' ? '-privacy' : '';
  // Run independently so a failed badge or title update can't block the icon.
  await Promise.allSettled([
    chrome.action.setIcon({
      tabId,
      path: {
        16: `assets/icons/icon16${suffix}.png`,
        32: `assets/icons/icon32${suffix}.png`,
        48: `assets/icons/icon48${suffix}.png`,
      },
    }),
    chrome.action.setBadgeText({ tabId, text: '' }),
    chrome.action.setTitle({
      tabId,
      title: context === 'privacy' ? 'Aqua — Privacy Zone' :
        context === 'coding' ? 'Aqua by TechBoy — Coding platform' :
        context === 'unavailable' ? 'Aqua by TechBoy — Page address unavailable' : 'Aqua by TechBoy',
    }),
  ]);
}
