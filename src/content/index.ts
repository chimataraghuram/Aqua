import { CodeChefAdapter } from './codechef/adapter';
import { GeeksforGeeksAdapter } from './geeksforgeeks/adapter';
import { HackerRankAdapter } from './hackerrank/adapter';
import { LeetCodeAdapter } from './leetcode/adapter';
import { problemKey } from './observe-submission';
import type { PlatformAdapter } from './types';
import type { SyncRecord } from '../shared/types';

function mountAquaPushPill(platform: string, onManualPush?: () => void) {
  if (!chrome?.runtime?.id || document.getElementById('aqua-push-pill')) return;

  const style = document.createElement('style');
  style.id = 'aqua-push-style';
  style.textContent =
    '@keyframes aquaSpin{to{transform:rotate(360deg)}}@keyframes aquaPop{0%{transform:scale(0.4);opacity:0}70%{transform:scale(1.2)}100%{transform:scale(1);opacity:1}}@keyframes aquaJelly{0%{transform:translateX(-50%) scale(1)}40%{transform:translateX(-50%) scale(1.05,0.95)}75%{transform:translateX(-50%) scale(0.98,1.02)}100%{transform:translateX(-50%) scale(1)}}@keyframes aquaPulse{0%,100%{box-shadow:inset 0 1px 1px rgba(255,255,255,0.45),0 0 0 1px rgba(56,189,248,0.6),0 0 16px rgba(56,189,248,0.45),0 6px 20px rgba(45,212,191,0.3)}50%{box-shadow:inset 0 1px 1px rgba(255,255,255,0.6),0 0 0 1.5px rgba(45,212,191,0.85),0 0 24px rgba(56,189,248,0.7),0 6px 24px rgba(129,140,248,0.45)}}#aqua-push-pill{position:fixed;top:6px;left:66%;transform:translateX(-50%);z-index:999999;display:flex;align-items:center;justify-content:center;gap:10px;height:34px;min-width:82px;padding:0 12px;overflow:hidden;backdrop-filter:blur(16px) saturate(180%);border-radius:9999px;background:linear-gradient(160deg,rgba(14,25,45,0.82),rgba(8,15,30,0.92)) padding-box,linear-gradient(135deg,#2dd4bf,#38bdf8,#818cf8) border-box;border:1.5px solid transparent;color:#f8fafc;font:700 15px/1.2 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;letter-spacing:0.05em;white-space:nowrap;box-shadow:inset 0 1px 1px rgba(255,255,255,0.35),inset 0 -2px 6px rgba(56,189,248,0.2),0 0 16px rgba(56,189,248,0.35),0 6px 20px rgba(15,23,42,0.4);cursor:pointer;transition:transform 0.35s cubic-bezier(0.22,1,0.36,1),box-shadow 0.35s ease,padding 0.45s cubic-bezier(0.22,1,0.36,1),min-width 0.45s cubic-bezier(0.22,1,0.36,1)}#aqua-push-pill[data-state="syncing"],#aqua-push-pill[data-state="done"],#aqua-push-pill[data-state="error"]{padding:0 22px;min-width:150px;animation:aquaJelly 0.45s cubic-bezier(0.22,1,0.36,1)}#aqua-push-pill[data-state="syncing"]{background:linear-gradient(160deg,rgba(14,25,45,0.85),rgba(8,15,30,0.92)) padding-box,linear-gradient(135deg,#2dd4bf,#38bdf8,#818cf8) border-box;animation:aquaJelly 0.45s cubic-bezier(0.22,1,0.36,1),aquaPulse 1.6s ease-in-out infinite}#aqua-push-pill[data-state="done"]{background:linear-gradient(160deg,rgba(14,25,45,0.85),rgba(8,15,30,0.92)) padding-box,linear-gradient(135deg,#22c55e,#10b981) border-box;box-shadow:inset 0 1px 1px rgba(255,255,255,0.35),0 0 0 1px rgba(34,197,94,0.45),0 6px 20px rgba(34,197,94,0.35)}#aqua-push-pill[data-state="error"]{background:linear-gradient(160deg,rgba(14,25,45,0.85),rgba(8,15,30,0.92)) padding-box,linear-gradient(135deg,#ef4444,#f97316) border-box;box-shadow:inset 0 1px 1px rgba(255,255,255,0.35),0 0 0 1px rgba(239,68,68,0.45),0 6px 20px rgba(239,68,68,0.35)}#aqua-push-status:empty,#aqua-push-label:empty{display:none!important}#aqua-push-pill:hover{transform:translateX(-50%) translateY(-2px);box-shadow:inset 0 1px 1px rgba(255,255,255,0.5),0 8px 26px rgba(56,189,248,0.5)}';
  style.textContent += `
    #aqua-push-pill:is([data-platform="leetcode"], [data-platform="hackerrank"]) {
      top: auto;
      bottom: clamp(20px, 8vh, 52px);
    }
    #aqua-push-pill[data-placement="inline"] {
      position: static;
      width: max-content;
      margin: 6px auto 8px;
      transform: none;
    }
    #aqua-push-pill[data-placement="inline"]:hover { transform: translateY(-2px); }
    #aqua-push-pill[data-placement="inline"]:is([data-state="syncing"], [data-state="done"], [data-state="error"]) {
      animation-name: aquaInlineJelly;
    }
    #aqua-push-pill[data-placement="inline"][data-state="syncing"] {
      animation-name: aquaInlineJelly, aquaPulse;
    }
    @keyframes aquaInlineJelly {
      0%, 100% { transform: scale(1); }
      40% { transform: scale(1.05, 0.95); }
      75% { transform: scale(0.98, 1.02); }
    }
    @media (max-width: 1100px), (max-height: 600px) {
      #aqua-push-pill {
        --aqua-pill-size: min(1vw, 2.5vh);
        --aqua-pill-max-width: calc(50vw - 12px);
        box-sizing: border-box;
        max-width: var(--aqua-pill-max-width);
        height: clamp(26px, calc(22px + var(--aqua-pill-size)), 34px);
        min-width: min(82px, var(--aqua-pill-max-width));
        padding-inline: clamp(5px, var(--aqua-pill-size), 12px);
        gap: clamp(3px, var(--aqua-pill-size), 10px);
        font-size: clamp(11px, calc(7px + var(--aqua-pill-size)), 15px);
      }
      #aqua-push-pill:is([data-state="syncing"], [data-state="done"], [data-state="error"]) {
        min-width: min(clamp(100px, 17vw, 150px), var(--aqua-pill-max-width));
        padding-inline: clamp(5px, 1.5vw, 14px);
      }
      #aqua-push-pill > img {
        flex: 0 0 auto;
        width: clamp(32px, calc(30px + 2 * var(--aqua-pill-size)), 58px);
        height: auto;
      }
      #aqua-push-status { flex: 0 0 auto; }
      #aqua-push-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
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
  status.style.display = 'inline-flex';

  const label = document.createElement('span');
  label.id = 'aqua-push-label';
  label.setAttribute('aria-live', 'polite');
  label.textContent = '';

  const img = document.createElement('img');
  img.src = chrome.runtime.getURL('assets/icons/icon128.png');
  img.alt = 'Aqua sync status';
  img.width = 58;
  img.height = 58;
  img.style.mixBlendMode = 'lighten';
  img.style.filter = 'contrast(1.15) saturate(1.15)';

  pill.append(status, label, img);
  if (onManualPush) pill.addEventListener('click', onManualPush);
  const header = platform === 'hackerrank' ? document.querySelector('h1.page-label')?.closest('.content-header-wrapper') : null;
  if (header) {
    pill.dataset.placement = 'inline';
    header.after(pill);
  } else {
    document.body.appendChild(pill);
  }
}

let lastCommitUrl = '';
let resetTimer: ReturnType<typeof setTimeout> | undefined;

function setAquaPushState(
  state: 'syncing' | 'done' | 'already-solved' | 'error' | 'notice' | 'idle',
  message?: string
) {
  const pill = document.getElementById('aqua-push-pill');
  const status = document.getElementById('aqua-push-status');
  const label = document.getElementById('aqua-push-label');
  if (!pill || !status || !label) return;

  clearTimeout(resetTimer);
  pill.dataset.state = state;
  pill.title = message || '';

  if (state === 'syncing') {
    lastCommitUrl = '';
    const spinner = document.createElement('span');
    spinner.style.cssText =
      'width:18px;height:18px;border:2.5px solid rgba(56,189,248,0.2);border-top-color:#38bdf8;border-right-color:#818cf8;border-radius:50%;display:inline-block;box-shadow:0 0 12px rgba(56,189,248,0.6);animation:aquaSpin 0.7s cubic-bezier(0.4,0,0.2,1) infinite';
    status.replaceChildren(spinner);
    label.textContent = 'Syncing…';
  } else if (state === 'done') {
    const check = document.createElement('span');
    check.style.cssText = 'color:#22c55e;font-weight:900;font-size:18px;display:inline-block;text-shadow:0 0 12px rgba(34,197,94,0.75);animation:aquaPop 0.4s cubic-bezier(0.34,1.56,0.64,1)';
    check.textContent = '✓';
    status.replaceChildren(check);
    label.textContent = 'Synced';
    if (lastCommitUrl) pill.title = 'Click to view on GitHub';
    resetTimer = setTimeout(() => setAquaPushState('idle'), 3500);
  } else if (state === 'notice') {
    lastCommitUrl = '';
    status.replaceChildren();
    label.textContent = message || '';
    resetTimer = setTimeout(() => setAquaPushState('idle'), 3500);
  } else if (state === 'already-solved') {
    status.replaceChildren();
    label.textContent = message || 'Already solved';
    if (lastCommitUrl) pill.title = `${label.textContent} · Open on GitHub`;
  } else if (state === 'error') {
    lastCommitUrl = '';
    const cross = document.createElement('span');
    cross.style.cssText = 'color:#ef4444;font-weight:800;font-size:15px';
    cross.textContent = '✕';
    status.replaceChildren(cross);
    label.textContent = message || 'Failed';
    resetTimer = setTimeout(() => setAquaPushState('idle'), 3500);
  } else {
    lastCommitUrl = '';
    status.replaceChildren();
    label.textContent = '';
  }
}

type SyncResponse = {
  status?: SyncRecord['status'] | 'disabled' | 'paused';
  commitUrl?: string;
  reason?: 'already-solved' | 'path-in-use';
  error?: string;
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

function checkCurrentProblem() {
  if (!currentAdapter || !currentProblem || !chrome?.runtime?.id) return;
  const request = ++currentRequest;
  chrome.runtime.sendMessage({ type: 'CHECK_PROBLEM', url: `${location.origin}${location.pathname}` }, (result?: SyncResponse) => {
    const disconnected = chrome.runtime.lastError;
    if (!disconnected && request === currentRequest && result?.commitUrl) {
      lastCommitUrl = result.commitUrl;
      setAquaPushState('already-solved');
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
  document.getElementById('aqua-push-pill')?.remove();
  document.getElementById('aqua-push-style')?.remove();
  const request = ++captureRequest;
  if (!active || !chrome.runtime?.id) return;
  chrome.runtime.sendMessage({ type: 'GET_CAPTURE_STATE' }, (reply?: { enabled?: boolean }) => {
    if (chrome.runtime.lastError || request !== captureRequest || !reply?.enabled || problemKey() !== problem) return;
    mountCapture(active, problem);
  });
}

function mountCapture(active: PlatformAdapter, problem: string) {
  mountAquaPushPill(active.platform, () => {
    if (lastCommitUrl) window.open(lastCommitUrl, '_blank', 'noopener');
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
    chrome.runtime.sendMessage({ type: 'SUBMISSION_ACCEPTED', submission }, (result?: SyncResponse) => {
      const disconnected = chrome.runtime.lastError;
      if (!isCurrent()) return;
      if (disconnected || result?.error) {
        setAquaPushState('error', result?.error || 'Reload page');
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
    if (document.getElementById('aqua-push-pill')?.dataset.state === 'already-solved') return;
    currentRequest++;
    setAquaPushState('error', 'Could not read the full editor');
  });
}

let lastPath = location.pathname;
function updateOnNavigation() {
  const replacedHeader = currentAdapter?.platform === 'hackerrank' &&
    cleanup && !document.getElementById('aqua-push-pill');
  if (lastPath === location.pathname && !replacedHeader) return;
  lastPath = location.pathname;
  updateMount(Boolean(replacedHeader));
}

updateMount();
chrome.runtime.onMessage.addListener((message, sender) => {
  if (sender.id === chrome.runtime.id && message?.type === 'AQUA_CAPTURE_CHANGED') updateMount(true);
});
window.addEventListener('popstate', updateOnNavigation);
(window as Window & { navigation?: EventTarget }).navigation?.addEventListener('currententrychange', updateOnNavigation);
new MutationObserver(updateOnNavigation).observe(document.documentElement, { childList: true, subtree: true });
