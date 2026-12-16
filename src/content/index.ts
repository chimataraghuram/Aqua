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
  style.textContent = `
    @keyframes aquaSpin { to { transform: rotate(360deg); } }
    #aqua-push-pill {
      position: fixed;
      top: 6px;
      left: 66%;
      transform: translateX(-50%);
      z-index: 999999;
      display: flex;
      align-items: center;
      box-sizing: border-box;
      max-width: calc(68vw - 12px);
      min-height: 32px;
      padding: 3px 9px;
      border: 1px solid #38bdf8;
      border-radius: 999px;
      background: rgba(12, 27, 47, .94);
      color: #f8fafc;
      font: 650 13px/1.2 system-ui, sans-serif;
      box-shadow: 0 3px 10px rgba(15, 23, 42, .28);
      cursor: pointer;
    }
    #aqua-push-pill[data-platform="codechef"] { max-width: calc(70vw - 12px); }
    #aqua-push-pill[data-platform="geeksforgeeks"] { max-width: calc(50vw - 12px); }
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
    #aqua-push-pill[data-state="done"] { border-color: #34d399; }
    #aqua-push-pill[data-state="error"] { border-color: #fb7185; }
    #aqua-push-pill > img { flex: none; width: 22px; height: 22px; object-fit: contain; }
    #aqua-push-details {
      display: grid;
      grid-template-columns: 0fr;
      opacity: 0;
      transition: grid-template-columns .24s ease, opacity .2s ease;
    }
    #aqua-push-pill[data-expanded="true"] #aqua-push-details,
    #aqua-push-pill[data-state="already-solved"]:is(:hover, :focus-visible) #aqua-push-details {
      grid-template-columns: 1fr;
      opacity: 1;
    }
    #aqua-push-details > span {
      display: flex;
      min-width: 0;
      align-items: center;
      gap: 5px;
      overflow: hidden;
    }
    #aqua-push-status { flex: none; margin-left: 6px; }
    #aqua-push-label { min-width: 0; overflow-wrap: anywhere; text-align: left; }
    @media (max-width: 600px) {
      #aqua-push-pill { font-size: 11px; min-height: 27px; padding: 3px 7px; }
      #aqua-push-pill > img { width: 18px; height: 18px; }
      #aqua-push-pill[data-platform="leetcode"] { top: clamp(88px, 11vh, 108px); bottom: auto; right: clamp(110px, 16vw, 210px); }
      @media (max-width: 900px) {
        #aqua-push-pill[data-platform="leetcode"] { top: 64px; right: 16px; }
      }
    }
    @media (prefers-reduced-motion: reduce) {
      #aqua-push-details { transition: none; }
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
  status.style.display = 'inline-flex';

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
  pill.dataset.expanded = String(state !== 'idle');
  if (state !== 'idle' && state !== 'syncing') {
    resetTimer = setTimeout(() => { pill.dataset.expanded = 'false'; }, 3800);
  }
  pill.title = message || '';

  if (state === 'syncing') {
    lastCommitUrl = '';
    const spinner = document.createElement('span');
    spinner.style.cssText =
      'width:12px;height:12px;border:2px solid rgba(56,189,248,0.25);border-top-color:#38bdf8;border-radius:50%;display:inline-block;animation:aquaSpin .9s linear infinite';
    status.replaceChildren(spinner);
    label.textContent = 'Syncing…';
  } else if (state === 'done') {
    const check = document.createElement('span');
    check.style.cssText = 'color:#34d399;font-weight:800;display:inline-block';
    check.textContent = '✓';
    status.replaceChildren(check);
    label.textContent = 'Synced';
    if (lastCommitUrl) pill.title = 'Click to view on GitHub';
  } else if (state === 'notice') {
    lastCommitUrl = '';
    status.replaceChildren();
    label.textContent = message || '';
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
  lastCommitUrl = '';
  document.getElementById('aqua-push-pill')?.remove();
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
    chrome.runtime.sendMessage({ type: 'SUBMISSION_ACCEPTED', submission, destinationKey }, (result?: SyncResponse) => {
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
