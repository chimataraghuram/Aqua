import { CodeChefAdapter } from './codechef/adapter';
import { GeeksforGeeksAdapter } from './geeksforgeeks/adapter';
import { HackerRankAdapter } from './hackerrank/adapter';
import { hackerRankLayoutChanged, placeHackerRankPill } from './hackerrank/placement';
import { LeetCodeAdapter } from './leetcode/adapter';
import { problemKey } from './observe-submission';
import type { PlatformAdapter } from './types';
import type { SyncRecord, SyncRecovery } from '../shared/types';

let hackerRankPill: HTMLElement | undefined;
const activePill = () => hackerRankPill ?? document.getElementById('aqua-push-pill');

function mountAquaPushPill(platform: string, onManualPush?: () => void) {
  if (!chrome?.runtime?.id || document.getElementById('aqua-push-pill')) return;

  const style = document.createElement('style');
  style.id = 'aqua-push-style';
  style.textContent = `
    @keyframes aquaSpin { to { transform: rotate(360deg); } }
    @keyframes aquaSyncCheck {
      from { opacity: .55; transform: scale(.75); }
      to { opacity: 1; transform: scale(1); }
    }
    #aqua-push-pill {
      --aqua-pill-height: 36px;
      position: fixed;
      top: 6px;
      left: 66%;
      transform: translateX(-50%);
      z-index: 999999;
      display: flex;
      align-items: center;
      box-sizing: border-box;
      max-width: calc(68vw - 12px);
      height: var(--aqua-pill-height);
      overflow: hidden;
      padding: 3px 9px;
      border: 1px solid #38bdf8;
      border-radius: 999px;
      background: rgba(12, 27, 47, .94);
      color: #f8fafc;
      font: 650 13px/1.2 system-ui, sans-serif;
      box-shadow: 0 3px 10px rgba(15, 23, 42, .28);
      cursor: pointer;
      transition: background-color .18s ease, border-color .18s ease, color .18s ease;
    }
    #aqua-push-pill[data-platform="codechef"] { max-width: calc(70vw - 12px); }
    #aqua-push-pill[data-platform="geeksforgeeks"] { max-width: calc(50vw - 12px); }
    #aqua-push-pill:is([data-placement="hackerrank-toolbar"], [data-placement="hackerrank-editor"]) {
      position: relative;
      inset: auto;
      z-index: 1;
      transform: none;
      align-self: center;
      flex: 0 1 auto;
      min-width: 34px;
      max-width: min(180px, 23vw);
      --aqua-pill-height: 34px;
      margin-inline-end: 8px;
      padding-inline: 5px;
    }
    #aqua-push-pill[data-placement="hackerrank-editor"] { margin: 4px 8px; }
    #aqua-push-pill[data-placement="hackerrank-fullscreen-editor"] {
      position: absolute;
      inset: 8px 24px auto auto;
      transform: none;
      max-width: min(240px, calc(100% - 48px));
    }
    #aqua-push-pill[data-platform="leetcode"] { top: 58px; }
    #aqua-push-pill[data-placement="editor-toolbar"] {
      position: relative;
      inset: auto;
      transform: none;
      flex: none;
      padding: 2px 5px;
      margin-inline: 4px;
      --aqua-pill-height: 34px;
      max-width: min(180px, 30vw);
    }
    #aqua-push-pill[data-placement="editor-toolbar"] > img { width: 19px; height: 19px; }
    .flexlayout__tabset_tabbar_outer:has(> #aqua-push-pill[data-placement="code-header"]) { position: relative; }
    #aqua-push-pill[data-placement="code-header"] {
      position: absolute;
      inset: 50% auto auto var(--aqua-header-center, 50%);
      transform: translate(-50%, -50%);
      padding: 2px 5px;
      --aqua-pill-height: 34px;
      max-width: var(--aqua-header-width, min(270px, max(36px, calc(100% - 144px))));
    }
    #aqua-push-pill[data-placement="code-header"] > img { width: 19px; height: 19px; }
    #aqua-push-pill[data-placement="narrow-editor"] {
      inset: clamp(8px, calc(100vh - 44px), 132px) 8px auto auto;
      transform: none;
      max-width: min(270px, calc(100vw - 16px));
    }
    #aqua-push-pill[data-placement="inline"] {
      position: static;
      width: max-content;
      margin: 6px auto 8px;
      transform: none;
    }
    #aqua-push-pill[data-state="done"][data-expanded="true"] {
      border-color: #4ade80;
      background-color: #166534;
      color: #f0fdf4;
    }
    #aqua-push-pill:is([data-state="done"], [data-state="already-solved"]) #aqua-push-label {
      padding-inline-end: 8px;
    }
    #aqua-push-pill[data-state="already-solved"] #aqua-push-status {
      color: #86efac;
    }
    #aqua-push-pill[data-state="error"] { border-color: #fb7185; }
    #aqua-push-pill > img { flex: none; width: 22px; height: 22px; object-fit: contain; }
    #aqua-push-pill[data-state="done"] #aqua-push-status > span {
      animation: aquaSyncCheck .2s ease-out backwards;
    }
    #aqua-push-details {
      display: grid;
      min-width: 0;
      max-height: 100%;
      overflow: hidden;
      grid-template-columns: 0fr;
      grid-template-rows: 0fr;
      opacity: 0;
      transition: grid-template-columns .2s cubic-bezier(.2,.8,.2,1), opacity .16s ease;
    }
    #aqua-push-pill[data-expanded="true"] #aqua-push-details,
    #aqua-push-pill[data-state="already-solved"]:is(:hover, :focus-visible) #aqua-push-details {
      grid-template-columns: 1fr;
      grid-template-rows: 1fr;
      opacity: 1;
    }
    #aqua-push-details > span {
      display: flex;
      min-width: 0;
      min-height: 0;
      align-items: center;
      gap: 5px;
      overflow: hidden;
    }
    #aqua-push-status { display: inline-flex; flex: none; margin-left: 6px; }
    #aqua-push-status:empty { display: none; }
    #aqua-push-status:empty + #aqua-push-label { margin-left: 6px; }
    #aqua-push-label {
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      min-width: 0;
      overflow: hidden;
      overflow-wrap: break-word;
      line-height: 14px;
      text-align: left;
    }
    #aqua-push-pill:is([data-state="syncing"], [data-state="done"], [data-state="already-solved"], [data-state="error"], [data-state="notice"]) #aqua-push-label {
      display: block;
      white-space: nowrap;
      text-overflow: ellipsis;
      line-height: 16px;
    }
    @media (max-width: 600px) {
      #aqua-push-pill { --aqua-pill-height: 32px; font-size: 11px; padding: 2px 7px; }
      #aqua-push-pill > img { width: 18px; height: 18px; }
      #aqua-push-label { line-height: 12px; }
    }
    @media (prefers-reduced-motion: reduce) {
      #aqua-push-pill, #aqua-push-details { transition: none; }
      #aqua-push-status > span { animation: none !important; }
    }
  `;
  document.head.appendChild(style);

  const pill = document.createElement('button');
  pill.id = 'aqua-push-pill';
  pill.type = 'button';
  pill.dataset.platform = platform;
  pill.dataset.state = 'idle';
  if (platform === 'codechef') pill.style.left = '35%';
  if (platform === 'geeksforgeeks') pill.style.left = '75%';

  const status = document.createElement('span');
  status.id = 'aqua-push-status';

  const label = document.createElement('span');
  label.id = 'aqua-push-label';
  label.setAttribute('aria-live', 'polite');
  label.textContent = '';

  const img = document.createElement('img');
  img.src = chrome.runtime.getURL('assets/icons/icon128.png');
  img.alt = 'Aqua sync status';
  img.width = 22;
  img.height = 22;

  const details = document.createElement('span');
  details.id = 'aqua-push-details';
  const detailsContent = document.createElement('span');
  detailsContent.append(status, label);
  details.append(detailsContent);
  pill.append(img, details);
  if (onManualPush) pill.addEventListener('click', onManualPush);
  if (platform === 'hackerrank') {
    hackerRankPill = pill;
    placeHackerRankPill(pill);
  } else {
    document.body.appendChild(pill);
    if (platform === 'leetcode') placeLeetCodePill(pill);
  }
}

function placeLeetCodePill(pill: HTMLElement) {
  const codeTab = document.querySelector('.flexlayout__tab_button .fa-code')?.closest('.flexlayout__tab_button');
  const codeHeader = codeTab?.closest('.flexlayout__tabset_tabbar_outer');
  const viewportWidth = document.documentElement.clientWidth;
  if (codeHeader && codeTab) {
    const header = codeHeader.getBoundingClientRect();
    const left = Math.max(8, codeTab.getBoundingClientRect().right + 8);
    const right = Math.min(viewportWidth - 8, header.right - 72);
    const available = right - left;
    // LeetCode can keep the editor wider than the window. Use only the visible
    // portion of its header and preserve room for the title and toolbar.
    if (available < 136) {
      floatLeetCodePill(pill);
      return;
    }
    if (header.left < 0 || header.right > viewportWidth) {
      pill.style.setProperty('--aqua-header-center', `${(left + right) / 2 - header.left}px`);
      pill.style.setProperty('--aqua-header-width', `${Math.min(270, available)}px`);
    } else {
      pill.style.removeProperty('--aqua-header-center');
      pill.style.removeProperty('--aqua-header-width');
    }
    if (pill.parentElement !== codeHeader) {
      pill.dataset.placement = 'code-header';
      codeHeader.appendChild(pill);
    }
    return;
  }

  const language = document.querySelector('#editor [data-e2e-locator="lang-selector-button"]');
  const editor = language?.closest('#editor');
  if (!language || !editor) {
    floatLeetCodePill(pill);
    return;
  }
  let toolbar = language;
  while (toolbar.parentElement && toolbar.parentElement !== editor) toolbar = toolbar.parentElement;
  const controls = toolbar.lastElementChild;
  const bounds = toolbar.getBoundingClientRect();
  if (!controls || controls.contains(language) || bounds.left < 0 || bounds.right > viewportWidth) {
    floatLeetCodePill(pill);
    return;
  }
  if (pill.parentElement === toolbar) return;
  pill.dataset.placement = 'editor-toolbar';
  toolbar.insertBefore(pill, controls);
}

function floatLeetCodePill(pill: HTMLElement) {
  pill.dataset.placement = 'narrow-editor';
  if (pill.parentElement !== document.body) document.body.appendChild(pill);
}

let lastCommitUrl = '';
let resetTimer: ReturnType<typeof setTimeout> | undefined;
const solveHint = 'Focus on solving. Aqua handles sync.';

function setAquaPushState(
  state: 'syncing' | 'done' | 'already-solved' | 'error' | 'notice' | 'idle' | 'hint',
  message?: string,
  recovery?: SyncRecovery,
) {
  const pill = activePill();
  const status = pill?.querySelector<HTMLElement>('#aqua-push-status');
  const label = pill?.querySelector<HTMLElement>('#aqua-push-label');
  if (!pill || !status || !label) return;

  clearTimeout(resetTimer);
  pill.dataset.state = state;
  if (recovery) pill.dataset.recovery = recovery;
  else delete pill.dataset.recovery;
  pill.dataset.expanded = String(state !== 'idle');
  if (state !== 'idle' && state !== 'syncing') {
    resetTimer = setTimeout(() => {
      if (state === 'hint' && pill.isConnected) setAquaPushState('idle');
      else pill.dataset.expanded = 'false';
    }, 3800);
  }
  pill.title = recovery ? `${message || ''} Click to open the Aqua page.` : message || '';

  if (state === 'syncing') {
    lastCommitUrl = '';
    const spinner = document.createElement('span');
    spinner.style.cssText =
      'width:12px;height:12px;border:2px solid rgba(56,189,248,0.25);border-top-color:#38bdf8;border-radius:50%;display:inline-block;animation:aquaSpin .9s linear infinite';
    status.replaceChildren(spinner);
    label.textContent = 'Syncing…';
  } else if (state === 'done' || state === 'already-solved') {
    const check = document.createElement('span');
    check.style.cssText = 'font-weight:800;display:inline-block';
    check.setAttribute('aria-hidden', 'true');
    check.textContent = '✓';
    status.replaceChildren(...(message === 'File already exists' ? [] : [check]));
    label.textContent = state === 'done' ? 'Synced' : message || 'Already solved';
    if (lastCommitUrl) pill.title = `${label.textContent} · Open on GitHub`;
  } else if (state === 'notice' || state === 'hint') {
    lastCommitUrl = '';
    status.replaceChildren();
    label.textContent = shortPillMessage(message);
  } else if (state === 'error') {
    lastCommitUrl = '';
    const cross = document.createElement('span');
    cross.style.cssText = 'color:#ef4444;font-weight:800;font-size:15px';
    cross.textContent = '✕';
    status.replaceChildren(cross);
    label.textContent = shortPillMessage(message) || 'Sync failed';
  } else {
    lastCommitUrl = '';
    status.replaceChildren();
    label.textContent = '';
  }
}

function shortPillMessage(message?: string) {
  if (message?.startsWith('Repository or branch unavailable')) return 'Repo or branch unavailable';
  if (message?.startsWith('GitHub sign-in expired')) return 'Reconnect GitHub';
  return message || '';
}

type SyncResponse = {
  status?: SyncRecord['status'] | 'disabled' | 'paused';
  commitUrl?: string;
  reason?: 'already-solved' | 'path-in-use';
  error?: string;
  recovery?: SyncRecovery;
};

const adapters: PlatformAdapter[] = [
  new LeetCodeAdapter(),
  new GeeksforGeeksAdapter(),
  new CodeChefAdapter(),
  new HackerRankAdapter(),
];

let currentAdapter: PlatformAdapter | undefined;
let currentProblem: string | undefined;
let cleanup: (() => void) | undefined;
let currentRequest = 0;

function checkCurrentProblem(showHint = false) {
  if (!currentAdapter || !currentProblem || !chrome?.runtime?.id) return;
  const request = ++currentRequest;
  chrome.runtime.sendMessage({ type: 'CHECK_PROBLEM', url: `${location.origin}${location.pathname}` }, (result?: SyncResponse) => {
    const disconnected = chrome.runtime.lastError;
    const pill = activePill();
    if (request !== currentRequest || !pill) return;
    if (disconnected || result?.error || !result) {
      const error = result?.error === 'Invalid or unauthorized message' ? undefined : result?.error;
      pill.title = error || 'Aqua could not check GitHub. Click to retry.';
      if (showHint || result?.recovery) {
        setAquaPushState('notice', error || 'Could not check GitHub. Try again.', result?.recovery);
      }
    } else if (result.commitUrl) {
      lastCommitUrl = result.commitUrl;
      setAquaPushState('already-solved');
    } else {
      pill.dataset.unsolved = 'true';
      if (showHint) setAquaPushState('hint', solveHint);
    }
  });
}

let captureRequest = 0;

function updateMount(force = false) {
  const active = adapters.find(adapter => adapter.isPage());
  const problem = problemKey();
  if (!force && currentAdapter === active && currentProblem === problem) return;

  cleanup?.();
  cleanup = undefined;
  currentAdapter = active;
  currentProblem = problem;
  currentRequest++;
  lastCommitUrl = '';
  activePill()?.remove();
  hackerRankPill = undefined;
  document.getElementById('aqua-push-style')?.remove();
  const request = ++captureRequest;
  if (!active || !chrome.runtime?.id) return;
  chrome.runtime.sendMessage({ type: 'GET_CAPTURE_STATE' }, (reply?: { enabled?: boolean; destinationKey?: string }) => {
    if (chrome.runtime.lastError || request !== captureRequest || !reply?.enabled || problemKey() !== problem) return;
    mountCapture(active, problem, reply.destinationKey);
  });
}

function mountCapture(active: PlatformAdapter, problem: string, destinationKey?: string) {
  mountAquaPushPill(active.platform, () => {
    const pill = activePill();
    const target = pill?.dataset.recovery;
    if (target === 'github' || target === 'repository') {
      chrome.runtime.sendMessage({ type: 'OPEN_SYNC_RECOVERY', target }, () => { void chrome.runtime.lastError; });
    } else if (lastCommitUrl) window.open(lastCommitUrl, '_blank', 'noopener');
    else if (pill?.dataset.state === 'idle' || pill?.dataset.state === 'notice') {
      if (pill.dataset.unsolved === 'true') setAquaPushState('hint', solveHint);
      else checkCurrentProblem(true);
    }
  });
  checkCurrentProblem();

  cleanup = active.observe(submission => {
    const request = ++currentRequest;
    const isCurrent = () => currentRequest === request && active.isPage() && problemKey() === problem;
    if (!chrome?.runtime?.id) {
      setAquaPushState('error', 'Reload page');
      return;
    }

    setAquaPushState('syncing');
    chrome.runtime.sendMessage({ type: 'SUBMISSION_ACCEPTED', submission, destinationKey }, (result?: SyncResponse) => {
      const disconnected = chrome.runtime.lastError;
      if (!isCurrent()) return;
      if (disconnected || result?.error) {
        setAquaPushState('error', result?.error || 'Reload page', result?.recovery);
        return;
      }

      switch (result?.status) {
        case 'success':
          lastCommitUrl = result.commitUrl || '';
          setAquaPushState('done');
          break;
        case 'disabled': setAquaPushState('notice', 'Platform disabled'); break;
        case 'paused': setAquaPushState('notice', 'Auto-sync off'); break;
        case 'skipped':
          lastCommitUrl = result.commitUrl || '';
          setAquaPushState('already-solved', result.reason === 'path-in-use' ? 'File already exists' : 'Already solved');
          break;
        default: setAquaPushState('error', 'Sync not confirmed');
      }
    });
  }, () => {
    if (activePill()?.dataset.state === 'already-solved') return;
    currentRequest++;
    setAquaPushState('error', 'Could not read the full editor');
  });
}

let lastPath = location.pathname;
function updateOnNavigation() {
  const pill = activePill();
  const platform = currentAdapter?.platform;
  if (pill && platform === 'leetcode') placeLeetCodePill(pill);
  const replacedHeader = platform === 'leetcode' && cleanup && !pill;
  if (lastPath === location.pathname && !replacedHeader) return;
  lastPath = location.pathname;
  updateMount(Boolean(replacedHeader));
}

updateMount();
chrome.runtime.onMessage.addListener((message, sender) => {
  if (sender.id === chrome.runtime.id && message?.type === 'AQUA_CAPTURE_CHANGED') updateMount(true);
});
window.addEventListener('popstate', updateOnNavigation);
if (location.hostname === 'leetcode.com') {
  let pendingLayout = 0;
  const updatePlacement = () => {
    if (pendingLayout) return;
    pendingLayout = requestAnimationFrame(() => {
      pendingLayout = 0;
      const pill = activePill();
      if (pill) placeLeetCodePill(pill);
    });
  };
  window.addEventListener('resize', updatePlacement);
  window.addEventListener('scroll', updatePlacement, { capture: true, passive: true });
}
(window as Window & { navigation?: EventTarget }).navigation?.addEventListener('currententrychange', updateOnNavigation);
if (location.hostname === 'www.hackerrank.com') {
  let placementFrame = 0;
  const schedulePlacement = () => {
    if (placementFrame) return;
    placementFrame = requestAnimationFrame(() => {
      placementFrame = 0;
      updateOnNavigation();
      if (hackerRankPill) placeHackerRankPill(hackerRankPill);
    });
  };
  document.addEventListener('fullscreenchange', schedulePlacement);
  window.addEventListener('resize', schedulePlacement);
  new MutationObserver(records => {
    if (lastPath !== location.pathname || hackerRankLayoutChanged(records)) schedulePlacement();
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'aria-hidden'] });
} else {
  new MutationObserver(updateOnNavigation).observe(document.documentElement, { childList: true, subtree: true });
}
