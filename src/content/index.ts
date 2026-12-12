import { CodeChefAdapter } from './codechef/adapter';
import { GeeksforGeeksAdapter } from './geeksforgeeks/adapter';
import { HackerRankAdapter } from './hackerrank/adapter';
import { LeetCodeAdapter } from './leetcode/adapter';
import type { PlatformAdapter } from './types';

function mountAquaPushPill(onManualPush?: () => void) {
  if (!chrome?.runtime?.id || document.getElementById('aqua-push-pill')) return;

  const style = document.createElement('style');
  style.textContent =
    '@keyframes aquaSpin{to{transform:rotate(360deg)}}@keyframes aquaPop{0%{transform:scale(0.4);opacity:0}70%{transform:scale(1.25)}100%{transform:scale(1);opacity:1}}#aqua-push-pill{position:fixed;top:6px;left:66%;transform:translateX(-50%);z-index:999999;display:flex;align-items:center;gap:8px;height:36px;padding:0 12px;backdrop-filter:blur(14px);border-radius:10px;background:rgba(10,15,28,0.92);color:#f8fafc;font:600 13px/1.2 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;box-shadow:0 8px 24px rgba(2,132,199,0.35);border:1px solid rgba(56,189,248,0.4);cursor:pointer;transition:transform 0.15s ease,box-shadow 0.15s ease}#aqua-push-status:empty,#aqua-push-label:empty{display:none!important}#aqua-push-pill:hover{transform:translateX(-50%) translateY(-2px);box-shadow:0 10px 28px rgba(2,132,199,0.5)}';
  document.head.appendChild(style);

  const pill = document.createElement('button');
  pill.id = 'aqua-push-pill';
  pill.type = 'button';

  const status = document.createElement('span');
  status.id = 'aqua-push-status';
  status.style.display = 'inline-flex';

  const label = document.createElement('span');
  label.id = 'aqua-push-label';
  label.textContent = 'Aqua';

  const img = document.createElement('img');
  img.src = chrome.runtime.getURL('icon48.png');
  img.width = 24;
  img.height = 24;
  img.style.borderRadius = '6px';

  pill.append(status, label, img);
  if (onManualPush) pill.addEventListener('click', onManualPush);
  document.body.appendChild(pill);
}

let lastCommitUrl = '';
let resetTimer: ReturnType<typeof setTimeout> | undefined;

function setAquaPushState(
  state: 'syncing' | 'done' | 'error' | 'idle',
  message?: string
) {
  const pill = document.getElementById('aqua-push-pill');
  const status = document.getElementById('aqua-push-status');
  const label = document.getElementById('aqua-push-label');
  if (!pill || !status || !label) return;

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
    setTimeout(() => {
      lastCommitUrl = '';
      setAquaPushState('idle');
    }, 3500);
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
    label.textContent = 'Aqua';
  }
}

function sendToBackground(
  payload: unknown,
  onSuccess: (commitUrl?: string) => void,
  onError: (msg: string) => void
) {
  if (!chrome?.runtime?.id) {
    onError('Reload page');
    return;
  }
  chrome.runtime.sendMessage(
    payload,
    (res?: { error?: string; commitUrl?: string }) => {
      if (chrome.runtime.lastError || res?.error) {
        onError(res?.error || 'Reload page');
        return;
      }
      onSuccess(res?.commitUrl);
    }
  );
}

const adapters: PlatformAdapter[] = [
  new LeetCodeAdapter(),
  new GeeksforGeeksAdapter(),
  new CodeChefAdapter(),
  new HackerRankAdapter(),
];

const active = adapters.find((adapter) => adapter.isPage());
if (active) {
  mountAquaPushPill(() => {
    if (lastCommitUrl) {
      window.open(lastCommitUrl, '_blank', 'noopener');
      return;
    }
    const submission = active.submission();
    if (!submission) {
      setAquaPushState('error', 'No accepted code');
      return;
    }
    setAquaPushState('syncing');
    sendToBackground(
      { type: 'SYNC', submission },
      (url) => {
        lastCommitUrl = url || '';
        setAquaPushState('done');
      },
      (msg) => setAquaPushState('error', msg)
    );
  });

  active.observe((submission) => {
    setAquaPushState('syncing');
    sendToBackground(
      { type: 'SUBMISSION_ACCEPTED', submission },
      (url) => {
        lastCommitUrl = url || '';
        setAquaPushState('done');
      },
      (msg) => setAquaPushState('error', msg)
    );
  });
}
