import { CodeChefAdapter } from './codechef/adapter';
import { GeeksforGeeksAdapter } from './geeksforgeeks/adapter';
import { HackerRankAdapter } from './hackerrank/adapter';
import { LeetCodeAdapter } from './leetcode/adapter';
import type { PlatformAdapter } from './types';

function mountAquaPushPill(platform: string, onManualPush?: () => void) {
  if (!chrome?.runtime?.id || document.getElementById('aqua-push-pill')) return;

  const style = document.createElement('style');
  style.textContent =
    '@keyframes aquaSpin{to{transform:rotate(360deg)}}@keyframes aquaPop{0%{transform:scale(0.4);opacity:0}70%{transform:scale(1.2)}100%{transform:scale(1);opacity:1}}@keyframes aquaJelly{0%{transform:translateX(-50%) scale(1)}40%{transform:translateX(-50%) scale(1.05,0.95)}75%{transform:translateX(-50%) scale(0.98,1.02)}100%{transform:translateX(-50%) scale(1)}}@keyframes aquaPulse{0%,100%{box-shadow:inset 0 1px 1px rgba(255,255,255,0.45),0 0 0 1px rgba(56,189,248,0.6),0 0 16px rgba(56,189,248,0.45),0 6px 20px rgba(45,212,191,0.3)}50%{box-shadow:inset 0 1px 1px rgba(255,255,255,0.6),0 0 0 1.5px rgba(45,212,191,0.85),0 0 24px rgba(56,189,248,0.7),0 6px 24px rgba(129,140,248,0.45)}}#aqua-push-pill{position:fixed;top:6px;left:66%;transform:translateX(-50%);z-index:999999;display:flex;align-items:center;justify-content:center;gap:10px;height:38px;min-width:118px;padding:0 24px;overflow:hidden;backdrop-filter:blur(16px) saturate(180%);border-radius:9999px;background:linear-gradient(180deg,rgba(255,255,255,0.22) 0%,rgba(14,25,45,0.72) 48%,rgba(8,15,30,0.9) 100%) padding-box,linear-gradient(135deg,#2dd4bf,#38bdf8,#818cf8) border-box;border:1.5px solid transparent;color:#f8fafc;font:700 15px/1.2 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;letter-spacing:0.05em;white-space:nowrap;box-shadow:inset 0 2px 3px rgba(255,255,255,0.65),inset 0 -3px 8px rgba(56,189,248,0.35),0 0 18px rgba(56,189,248,0.45),0 6px 20px rgba(2,132,199,0.35);cursor:pointer;transition:transform 0.35s cubic-bezier(0.22,1,0.36,1),box-shadow 0.35s ease,padding 0.45s cubic-bezier(0.22,1,0.36,1),min-width 0.45s cubic-bezier(0.22,1,0.36,1)}#aqua-push-pill[data-state="syncing"],#aqua-push-pill[data-state="done"],#aqua-push-pill[data-state="error"]{padding:0 22px;min-width:150px;animation:aquaJelly 0.45s cubic-bezier(0.22,1,0.36,1)}#aqua-push-pill[data-state="syncing"]{background:linear-gradient(160deg,rgba(14,25,45,0.85),rgba(8,15,30,0.92)) padding-box,linear-gradient(135deg,#2dd4bf,#38bdf8,#818cf8) border-box;animation:aquaJelly 0.45s cubic-bezier(0.22,1,0.36,1),aquaPulse 1.6s ease-in-out infinite}#aqua-push-pill[data-state="done"]{background:linear-gradient(160deg,rgba(14,25,45,0.85),rgba(8,15,30,0.92)) padding-box,linear-gradient(135deg,#22c55e,#10b981) border-box;box-shadow:inset 0 1px 1px rgba(255,255,255,0.35),0 0 0 1px rgba(34,197,94,0.45),0 6px 20px rgba(34,197,94,0.35)}#aqua-push-pill[data-state="error"]{background:linear-gradient(160deg,rgba(14,25,45,0.85),rgba(8,15,30,0.92)) padding-box,linear-gradient(135deg,#ef4444,#f97316) border-box;box-shadow:inset 0 1px 1px rgba(255,255,255,0.35),0 0 0 1px rgba(239,68,68,0.45),0 6px 20px rgba(239,68,68,0.35)}#aqua-push-status:empty,#aqua-push-label:empty{display:none!important}#aqua-push-pill:hover{transform:translateX(-50%) translateY(-2px);box-shadow:inset 0 1px 1px rgba(255,255,255,0.5),0 8px 26px rgba(56,189,248,0.5)}';
  document.head.appendChild(style);

  const pill = document.createElement('button');
  pill.id = 'aqua-push-pill';
  pill.type = 'button';
  pill.dataset.state = 'idle';
  if (platform === 'codechef') pill.style.left = '35%';
  if (platform === 'geeksforgeeks') pill.style.left = '75%';

  const status = document.createElement('span');
  status.id = 'aqua-push-status';
  status.style.display = 'inline-flex';

  const label = document.createElement('span');
  label.id = 'aqua-push-label';
  label.textContent = '';

  const img = document.createElement('img');
  img.src = chrome.runtime.getURL('icon48.png');
  img.width = 52;
  img.height = 52;
  img.style.mixBlendMode = 'lighten';
  img.style.transform = 'scaleX(1.95)';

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
    label.textContent = '';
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

let mounted = false;

function tryMount() {
  if (mounted) return;
  const active = adapters.find((adapter) => adapter.isPage());
  if (!active) return;
  mounted = true;

  mountAquaPushPill(active.platform, () => {
    if (lastCommitUrl) {
      window.open(lastCommitUrl, '_blank', 'noopener');
    }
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

tryMount();
if (!mounted) {
  let lastHref = location.href;
  const navObserver = new MutationObserver(() => {
    if (location.href !== lastHref) {
      lastHref = location.href;
      tryMount();
      if (mounted) navObserver.disconnect();
    }
  });
  navObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
}
