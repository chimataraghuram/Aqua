import { CodeChefAdapter } from './codechef/adapter';
import { GeeksforGeeksAdapter } from './geeksforgeeks/adapter';
import { HackerRankAdapter } from './hackerrank/adapter';
import { Code360Adapter } from './code360/adapter';
import { TakeYouForwardAdapter } from './takeuforward/adapter';
import { NeetCodeAdapter } from './neetcode/adapter';
import { hackerRankLayoutChanged, placeHackerRankPill } from './hackerrank/placement';
import { LeetCodeAdapter } from './leetcode/adapter';
import { CodeforcesAdapter } from './codeforces/adapter';
import { problemKey } from './observe-submission';
import { canUsePillHover, createTrailingFrameScheduler, isCurrentLifecycleRequest, isNewLogicalProblem, routeSignature, shouldRemountPill, shouldRepairDetachedPill } from './lifecycle';
import { canShowMotivationalQuote, ENTRY_QUOTE, IDLE_CLICK_QUOTE, festivalGreetingDuration, motivationalKind, stateAfterFestival, type EntryVerification } from './pill-behavior';
import { contentSeasonalEvent } from './seasonal-calendar';
import {
  achievementCopy,
  ACHIEVEMENT_SOLUTION_DURATION_MS,
  ACHIEVEMENT_STREAK_DURATION_MS,
  SYNCED_BEFORE_ACHIEVEMENT_MS,
  type AchievementCategory,
} from '../shared/achievements';
import type { PlatformAdapter } from './types';
import type { CodeforcesPendingSubmission, CodeforcesStatusCandidate, SyncOutcomeCode, SyncRecord, SyncRecovery, SyncRecoveryClass } from '../shared/types';

let hackerRankPill: HTMLElement | undefined;
let seasonalTimer: ReturnType<typeof setTimeout> | undefined;
let seasonalBoundaryAt: number | undefined;
let seasonalGreetingTimer: ReturnType<typeof setTimeout> | undefined;
let hoverExpandTimer: ReturnType<typeof setTimeout> | undefined;
let hoverCollapseTimer: ReturnType<typeof setTimeout> | undefined;
let greetedFestivalProblem = '';
let festivalGreetingStartedAt = 0;
const activePill = () => hackerRankPill ?? document.getElementById('aqua-push-pill');

// Keep the existing status affordance visible on newly audited platforms
// while their native submission workflows are being verified. This is a
// visibility-only state; it never captures code or starts synchronization.
function passivePlatform(): string | undefined {
  // Visibility-only integrations must stay on actual problem/editor routes;
  // never decorate a platform home page, dashboard, settings or catalog.
  const hasEditor = Boolean(document.querySelector('.monaco-editor, .ace_editor, .CodeMirror, .cm-editor, textarea'));
  if (location.hostname === 'neetcode.io' && /^\/problems\/[^/]+/.test(location.pathname)) return 'neetcode';
  if ((location.hostname === 'takeuforward.org' || location.hostname === 'www.takeuforward.org') &&
      (/\/problems?\/[^/]+/.test(location.pathname) || (location.pathname.startsWith('/plus/') && hasEditor))) return 'takeuforward';
  if ((/^(?:www\.)?naukri\.com$/.test(location.hostname) || /^(?:www\.)?code360\.com$/.test(location.hostname)) &&
      /^\/code360\/problems\/[^/]+/.test(location.pathname)) return 'code360';
  if (location.hostname === 'www.interviewbit.com' && /^\/problems\/[^/]+\/?$/.test(location.pathname)) return 'interviewbit';
  return undefined;
}

const FESTIVAL_PILL_STYLES: Record<string, { accent: string; surface: string; accessory: string; filter: string }> = {
  'republic-day': { accent: '#38bdf8', surface: 'rgba(5, 85, 150, .5)', accessory: '🇮🇳', filter: 'hue-rotate(185deg) saturate(1.25)' },
  'independence-day': { accent: '#4ade80', surface: 'rgba(20, 100, 55, .5)', accessory: '🪁', filter: 'hue-rotate(80deg) saturate(1.3)' },
  'children-day': { accent: '#38bdf8', surface: 'rgba(5, 85, 150, .5)', accessory: '🧒', filter: 'hue-rotate(185deg) saturate(1.25)' },
  'eid-ul-fitr': { accent: '#2dd4bf', surface: 'rgba(13, 94, 88, .5)', accessory: '🌙', filter: 'hue-rotate(150deg) saturate(1.2)' },
  'buddha-purnima': { accent: '#c084fc', surface: 'rgba(88, 28, 135, .5)', accessory: '🪷', filter: 'hue-rotate(255deg) saturate(1.25)' },
  onam: { accent: '#4ade80', surface: 'rgba(20, 100, 55, .5)', accessory: '🚣', filter: 'hue-rotate(80deg) saturate(1.3)' },
  'govardhan-puja': { accent: '#4ade80', surface: 'rgba(20, 100, 55, .5)', accessory: '🏔️', filter: 'hue-rotate(80deg) saturate(1.3)' },
  'bhai-dooj': { accent: '#fb7185', surface: 'rgba(136, 19, 55, .5)', accessory: '🪔', filter: 'hue-rotate(325deg) saturate(1.3)' },
  christmas: { accent: '#ff86b2', surface: 'rgba(115, 21, 70, .52)', accessory: '🎄', filter: 'hue-rotate(305deg) saturate(1.5)' },
  'new-year': { accent: '#b889ff', surface: 'rgba(68, 28, 132, .52)', accessory: '🎆', filter: 'hue-rotate(245deg) saturate(1.35)' },
  sankranti: { accent: '#ffb52e', surface: 'rgba(112, 55, 0, .52)', accessory: '🪁', filter: 'hue-rotate(25deg) saturate(1.45)' },
  'maha-shivaratri': { accent: '#bf7bff', surface: 'rgba(70, 24, 112, .5)', accessory: '🌙', filter: 'hue-rotate(250deg) saturate(1.3)' },
  holi: { accent: '#ff65dd', surface: 'rgba(111, 12, 91, .5)', accessory: '🎨', filter: 'hue-rotate(300deg) saturate(1.5)' },
  ugadi: { accent: '#83ff50', surface: 'rgba(9, 103, 44, .5)', accessory: '🥭', filter: 'hue-rotate(65deg) saturate(1.35)' },
  'rama-navami': { accent: '#ffb52e', surface: 'rgba(112, 55, 0, .5)', accessory: '🏹', filter: 'hue-rotate(20deg) saturate(1.4)' },
  'raksha-bandhan': { accent: '#ff6d91', surface: 'rgba(111, 16, 47, .5)', accessory: '🧿', filter: 'hue-rotate(320deg) saturate(1.35)' },
  janmashtami: { accent: '#44a8ff', surface: 'rgba(5, 63, 125, .52)', accessory: '🪶', filter: 'hue-rotate(190deg) saturate(1.3)' },
  'ganesh-chaturthi': { accent: '#ff9b36', surface: 'rgba(123, 46, 0, .5)', accessory: '🪔', filter: 'hue-rotate(15deg) saturate(1.45)' },
  navaratri: { accent: '#f05bff', surface: 'rgba(104, 13, 104, .5)', accessory: '🪄', filter: 'hue-rotate(280deg) saturate(1.4)' },
  dussehra: { accent: '#ff6974', surface: 'rgba(115, 19, 31, .5)', accessory: '🏹', filter: 'hue-rotate(330deg) saturate(1.4)' },
  diwali: { accent: '#ffd34d', surface: 'rgba(119, 68, 0, .52)', accessory: '🪔', filter: 'hue-rotate(35deg) saturate(1.45)' },
};

function refreshFestivalPill(pill: HTMLElement, greet = false) {
  // Seasonal decoration is optional. Never let a calendar/style failure block
  // the core pill mount on a coding platform (especially during cold starts).
  const setStyleIfChanged = (property: string, value: string) => {
    if (pill.style.getPropertyValue(property) !== value) pill.style.setProperty(property, value);
  };
  const removeStyleIfPresent = (property: string) => {
    if (pill.style.getPropertyValue(property)) pill.style.removeProperty(property);
  };
  try {
    const now = new Date();
    const event = contentSeasonalEvent(now);
    const festival = event?.festival;
    const style = festival ? FESTIVAL_PILL_STYLES[festival] : undefined;
    if (!style || !event) {
      festivalGreetingStartedAt = 0;
      delete pill.dataset.festival;
      delete pill.dataset.festivalAccessory;
      delete pill.dataset.festivalFlag;
      removeStyleIfPresent('--aqua-festival-accent');
      removeStyleIfPresent('--aqua-festival-surface');
      removeStyleIfPresent('--aqua-festival-filter');
      clearTimeout(seasonalTimer);
      seasonalTimer = undefined;
      seasonalBoundaryAt = undefined;
      return;
    }
    if (pill.dataset.festival !== festival) pill.dataset.festival = festival;
    if (pill.dataset.festivalAccessory !== style.accessory) pill.dataset.festivalAccessory = style.accessory;
    if (festival === 'republic-day') pill.dataset.festivalFlag = 'true'; else delete pill.dataset.festivalFlag;
    setStyleIfChanged('--aqua-festival-accent', style.accent);
    setStyleIfChanged('--aqua-festival-surface', style.surface);
    setStyleIfChanged('--aqua-festival-filter', style.filter);
    const greetingKey = currentProblem || location.pathname;
    if (greet && pill.dataset.state === 'idle' && greetingKey && greetedFestivalProblem !== `${festival}:${greetingKey}`) {
      greetedFestivalProblem = `${festival}:${greetingKey}`;
      festivalGreetingStartedAt = Date.now();
      const nowYear = new Date().getFullYear();
      const year = festival === 'new-year' && new Date().getMonth() === 11 ? nowYear + 1 : nowYear;
      const greeting = compactFestivalGreeting(festival || '', event.greeting.replace(/2027/g, String(year)));
      setAquaPushState('festival', greeting);
    }
    const boundaryAt = event.boundary.getTime();
    if (seasonalTimer === undefined || seasonalBoundaryAt !== boundaryAt) {
      clearTimeout(seasonalTimer);
      seasonalBoundaryAt = boundaryAt;
      const next = boundaryAt - Date.now();
      seasonalTimer = setTimeout(() => {
        seasonalTimer = undefined;
        seasonalBoundaryAt = undefined;
        if (pill.isConnected) refreshFestivalPill(pill);
      }, Math.max(1000, next));
    }
  } catch {
    delete pill.dataset.festival;
    delete pill.dataset.festivalAccessory;
    removeStyleIfPresent('--aqua-festival-accent');
    removeStyleIfPresent('--aqua-festival-surface');
    removeStyleIfPresent('--aqua-festival-filter');
    delete pill.dataset.festivalFlag;
    clearTimeout(seasonalTimer);
    seasonalTimer = undefined;
    seasonalBoundaryAt = undefined;
  }
}

function compactFestivalGreeting(festival: string, greeting: string) {
  const compact: Record<string, string> = {
    'republic-day': 'Happy Republic Day!', 'independence-day': 'Happy Independence Day!', 'children-day': "Happy Children's Day!", 'eid-ul-fitr': 'Eid Mubarak!',
    'buddha-purnima': 'Happy Buddha Purnima!', onam: 'Happy Onam!', 'govardhan-puja': 'Happy Govardhan Puja!', 'bhai-dooj': 'Happy Bhai Dooj!',
    christmas: 'Merry Christmas!',
    'new-year': greeting,
    sankranti: 'Happy Sankranti!',
    'maha-shivaratri': 'Happy Shivaratri!',
    holi: 'Happy Holi!',
    ugadi: 'Happy Ugadi!',
    'rama-navami': 'Happy Rama Navami!',
    'raksha-bandhan': 'Happy Raksha Bandhan!',
    janmashtami: 'Happy Janmashtami!',
    'ganesh-chaturthi': 'Happy Ganesh Chaturthi!',
    navaratri: 'Happy Navaratri!',
    dussehra: 'Happy Dussehra!',
    diwali: 'Happy Diwali!',
  };
  return compact[festival] || greeting.replace(/[🎄🎅🎉🎆🪁🌾🌙🌈🎨🌿🥭🪔🏹🧵💝🦚🪈🐘💃✨🪷🌸💜💫🚣🌼🌱🌺🍬🧒🎈🧸]/gu, '').replace(/\s+/g, ' ').trim();
}

function mountAquaPushPill(platform: string, onManualPush?: () => void) {
  if (document.getElementById('aqua-push-pill')) return;

  const style = document.createElement('style');
  style.id = 'aqua-push-style';
  style.textContent = `
    @keyframes aquaSpin { to { transform: rotate(360deg); } }
    @keyframes aquaSyncCheck {
      from { opacity: .55; transform: scale(.75); }
      to { opacity: 1; transform: scale(1); }
    }
    @keyframes aquaRetrySpin { to { transform: rotate(360deg); } }
    @keyframes aquaMilestonePop {
      0% { opacity: 0; transform: scale(.7) translateY(2px); }
      60% { opacity: 1; transform: scale(1.12) translateY(0); }
      to { opacity: 1; transform: scale(1) translateY(0); }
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
      width: 38px;
      max-width: min(38px, calc(100vw - 16px));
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
      transition: width .4s cubic-bezier(.22,1,.36,1), max-width .4s ease, background-color .24s ease, border-color .24s ease, color .24s ease, box-shadow .24s ease;
    }
    #aqua-push-pill[data-expanded="true"] { width: var(--aqua-pill-expanded-width, max-content); max-width: min(320px, calc(100vw - 16px)); }
    #aqua-push-pill:is([data-placement="hackerrank-toolbar"], [data-placement="hackerrank-editor"]) {
      position: relative;
      inset: auto;
      z-index: 1;
      transform: none;
      align-self: center;
      flex: 0 1 auto;
      min-width: 34px;
      width: 34px;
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
    #aqua-push-pill[data-placement="hackerrank-pending"] {
      top: auto;
      left: auto;
      right: 16px;
      bottom: 16px;
      transform: none;
    }
    #aqua-push-pill[data-platform="leetcode"] { top: 58px; }
    #aqua-push-pill[data-platform="codeforces"] { top: auto; left: auto; right: 16px; bottom: 16px; transform: none; }
    #aqua-push-pill[data-platform="neetcode"], #aqua-push-pill[data-platform="takeuforward"], #aqua-push-pill[data-platform="code360"] { left: 50%; right: auto; transform: translateX(-50%); }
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
    #aqua-push-pill[data-placement="editor-toolbar"][data-expanded="true"],
    #aqua-push-pill[data-placement="hackerrank-toolbar"][data-expanded="true"],
    #aqua-push-pill[data-placement="hackerrank-editor"][data-expanded="true"] { max-width: min(240px, 30vw); }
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
    #aqua-push-pill[data-kind="ready"] { border-color: #0ea5e9; background: rgba(14,165,233,.12); }
    #aqua-push-pill[data-kind="entry-hint"] { border-color: #22d3ee; background: rgba(8,145,178,.18); color: #cffafe; box-shadow: 0 0 10px rgba(34,211,238,.16); }
    #aqua-push-pill[data-kind="idle-hint"] { border-color: #c4b5fd; background: rgba(109,40,217,.16); color: #ede9fe; box-shadow: 0 0 10px rgba(196,181,253,.14); }
    #aqua-push-pill[data-kind="syncing"] { border-color: #38bdf8; background: rgba(14,165,233,.18); color: #e0f2fe; }
    #aqua-push-pill[data-kind="synced"] { border-color: #16a34a; background: rgba(22,163,74,.24); color: #f0fdf4; }
    #aqua-push-pill[data-kind="already-solved"] { border-color: #facc15; background: linear-gradient(135deg, rgba(161,98,7,.28), rgba(126,34,206,.18)); color: #fef3c7; box-shadow: 0 0 10px rgba(192,132,252,.2); }
    #aqua-push-pill[data-kind="pending"], #aqua-push-pill[data-kind="retrying"] { border-color: #f59e0b; background: rgba(180,83,9,.2); }
    #aqua-push-pill[data-kind="auth-error"], #aqua-push-pill[data-kind="repo-error"], #aqua-push-pill[data-kind="error"] { border-color: #ef4444; background: rgba(185,28,28,.22); color: #fff1f2; box-shadow: 0 0 12px rgba(239,68,68,.24); }
    #aqua-push-pill[data-kind="achievement"] {
      border-color: #fbbf24;
      background: linear-gradient(135deg, rgba(120, 53, 15, .42), rgba(12, 27, 47, .94));
      color: #fffbeb;
      box-shadow: 0 0 12px rgba(251, 191, 36, .24);
    }
    #aqua-push-pill[data-achievement-category="streak-milestone"]:not([data-festival]) {
      border-color: #fb923c;
      background: linear-gradient(135deg, rgba(154, 52, 18, .42), rgba(12, 27, 47, .94));
    }
    #aqua-push-pill[data-kind="achievement"] #aqua-push-status > span {
      display: inline-block;
      animation: aquaMilestonePop .38s cubic-bezier(.22,1,.36,1) both;
    }
    /* Seasonal context persists while temporary and functional states change. */
    #aqua-push-pill[data-festival] { border-color: var(--aqua-festival-accent); background: linear-gradient(135deg, var(--aqua-festival-surface), rgba(9, 20, 38, .9)); }
    #aqua-push-pill[data-festival][data-kind="auth-error"], #aqua-push-pill[data-festival][data-kind="repo-error"], #aqua-push-pill[data-festival][data-kind="error"] { border-color: #ef4444; background: linear-gradient(135deg, rgba(185,28,28,.32), var(--aqua-festival-surface)); }
    #aqua-push-pill[data-festival] { box-shadow: 0 0 10px color-mix(in srgb, var(--aqua-festival-accent), transparent 68%); }
    #aqua-push-pill[data-festival]:not([data-platform="codeforces"])[data-expanded="false"] { width: 52px; max-width: min(52px, calc(100vw - 16px)); }
    #aqua-push-pill[data-festival][data-kind="ready"], #aqua-push-pill[data-festival][data-kind="festival"] {
      border-color: var(--aqua-festival-accent);
      background: linear-gradient(135deg, var(--aqua-festival-surface), rgba(9, 20, 38, .9));
    }
    /* Functional semantics win over seasonal decoration while ornaments and
       the festival logo treatment remain visible. */
    #aqua-push-pill[data-festival][data-kind="syncing"] { border-color: #38bdf8; background: rgba(14,165,233,.18); color: #e0f2fe; box-shadow: 0 0 10px rgba(56,189,248,.2); }
    #aqua-push-pill[data-festival][data-kind="synced"] { border-color: #16a34a; background: rgba(22,163,74,.24); color: #f0fdf4; box-shadow: 0 0 10px rgba(34,197,94,.2); }
    #aqua-push-pill[data-festival][data-kind="already-solved"] { border-color: #facc15; background: linear-gradient(135deg, rgba(161,98,7,.28), rgba(126,34,206,.18)); color: #fef3c7; box-shadow: 0 0 10px rgba(192,132,252,.2); }
    #aqua-push-pill[data-festival][data-kind="pending"], #aqua-push-pill[data-festival][data-kind="retrying"] { border-color: #f59e0b; background: rgba(180,83,9,.2); color: #ffedd5; box-shadow: 0 0 10px rgba(245,158,11,.18); }
    #aqua-push-pill[data-festival][data-kind="auth-error"], #aqua-push-pill[data-festival][data-kind="repo-error"], #aqua-push-pill[data-festival][data-kind="error"] { border-color: #ef4444; background: rgba(185,28,28,.22); color: #fff1f2; box-shadow: 0 0 10px rgba(239,68,68,.24); }
    #aqua-push-pill[data-festival] > img { filter: var(--aqua-festival-filter); }
    #aqua-push-pill[data-festival]:not([data-expanded="true"]) { padding-inline: 9px 26px; min-width: 56px; }
    #aqua-push-pill[data-festival]::after { content: attr(data-festival-accessory); position: absolute; z-index: 2; right: 5px; top: 50%; transform: translateY(-55%); font-size: 12px; line-height: 1; pointer-events: none; filter: drop-shadow(0 0 3px rgba(255,255,255,.35)); }
    #aqua-push-pill[data-festival="republic-day"]::after { content: ''; width: 18px; height: 12px; background: url(${chrome.runtime.getURL('images/brand/india-flag.svg')}) center/contain no-repeat; filter: drop-shadow(0 0 3px rgba(255,255,255,.35)); }
    #aqua-push-pill[data-festival][data-expanded="true"]::after { opacity: .92; right: 7px; }
    #aqua-push-pill[data-festival][data-expanded="true"] #aqua-push-details { padding-inline-end: 20px; }
    #aqua-push-pill[data-festival][data-expanded="true"] #aqua-push-label { padding-inline-end: 0; }
    #aqua-push-pill[data-kind="syncing"] > img, #aqua-push-pill[data-kind="synced"] > img { filter: hue-rotate(82deg) saturate(1.35); }
    #aqua-push-pill[data-kind="already-solved"] > img { filter: hue-rotate(250deg) saturate(1.4); }
    #aqua-push-pill[data-kind="pending"] > img, #aqua-push-pill[data-kind="retrying"] > img { filter: hue-rotate(325deg) saturate(1.5); }
    #aqua-push-pill[data-kind="auth-error"] > img, #aqua-push-pill[data-kind="repo-error"] > img, #aqua-push-pill[data-kind="error"] > img { filter: saturate(1.8) hue-rotate(305deg); }
    #aqua-push-pill:is([data-state="done"], [data-state="already-solved"]) #aqua-push-label {
      padding-inline-end: 8px;
    }
    #aqua-push-pill[data-state="already-solved"] #aqua-push-status { color: #e9d5ff; }
    #aqua-push-pill > img { flex: none; width: 22px; height: 22px; object-fit: contain; }
    #aqua-push-pill[data-state="done"] #aqua-push-status > span {
      animation: aquaSyncCheck .2s ease-out backwards;
    }
    #aqua-push-pill[data-kind="retrying"] #aqua-push-status > span { display: inline-block; animation: aquaRetrySpin .9s linear infinite; }
    #aqua-push-details {
      display: grid;
      min-width: 0;
      max-height: 100%;
      overflow: hidden;
      grid-template-columns: 0fr;
      grid-template-rows: 0fr;
      opacity: 0;
      transition: grid-template-columns .4s cubic-bezier(.22,1,.36,1), opacity .24s ease, transform .4s ease;
      transform: translateX(-5px);
    }
    #aqua-push-pill[data-expanded="true"] #aqua-push-details,
    #aqua-push-pill[data-state="already-solved"]:is(:hover, :focus-visible) #aqua-push-details {
      grid-template-columns: 1fr;
      grid-template-rows: 1fr;
      opacity: 1;
      transform: translateX(0);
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
    #aqua-push-pill:is([data-state="syncing"], [data-state="done"], [data-state="already-solved"], [data-state="error"], [data-state="notice"], [data-state="festival"], [data-state="achievement"]) #aqua-push-label {
      display: block;
      white-space: nowrap;
      text-overflow: ellipsis;
      line-height: 16px;
    }
    @media (max-width: 600px) {
      #aqua-push-pill { --aqua-pill-height: 32px; font-size: 11px; padding: 2px 7px; }
      #aqua-push-pill > img { width: 18px; height: 18px; }
      #aqua-push-label { line-height: 12px; }
      #aqua-push-pill[data-platform="codeforces"] { right: 8px; bottom: 8px; }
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
  pill.dataset.kind = 'ready';
  pill.dataset.expanded = 'false';
  pill.dataset.entryVerification = 'unknown';
  if (platform === 'leetcode') leetcodeRepairRequest = -1;
  pill.title = 'Ready';
  pill.setAttribute('aria-label', 'Aqua sync status: Ready');
  if (platform === 'codechef') pill.style.left = '35%';
  if (platform === 'geeksforgeeks') pill.style.left = '75%';

  const status = document.createElement('span');
  status.id = 'aqua-push-status';

  const label = document.createElement('span');
  label.id = 'aqua-push-label';
  label.setAttribute('aria-live', 'polite');
  label.textContent = 'Ready';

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
  let hoverActive = false;
  let hoverZone: DOMRect | undefined;
  const expandForHover = () => {
    // Hover is only a compact idle affordance. Functional states keep their
    // own expanded presentation and must never be replaced by Ready.
    if (!canUsePillHover(pill.dataset.state, pill.dataset.recovery)) return;
    if (hoverActive && pill.dataset.expanded === 'true') return;
    hoverActive = true;
    hoverZone = pill.getBoundingClientRect();
    clearTimeout(hoverExpandTimer);
    clearTimeout(hoverCollapseTimer);
    hoverExpandTimer = setTimeout(() => {
      if (pill.isConnected) setPillExpanded(pill, true);
    }, 150);
  };
  const collapseAfterHover = () => {
    clearTimeout(hoverExpandTimer);
    clearTimeout(hoverCollapseTimer);
    hoverCollapseTimer = setTimeout(() => {
      if (pill.dataset.state !== 'syncing' && pill.dataset.recovery === undefined) {
        hoverActive = false;
        hoverZone = undefined;
        setPillExpanded(pill, false);
      }
    }, 500);
  };
  pill.addEventListener('mouseenter', expandForHover);
  pill.addEventListener('mouseleave', collapseAfterHover);
  pill.addEventListener('focus', expandForHover);
  pill.addEventListener('blur', collapseAfterHover);
  const hoverMove = (event: MouseEvent) => {
    if (!pill.isConnected || document.activeElement === pill) return;
    const rect = hoverZone || pill.getBoundingClientRect();
    const near = event.clientX >= rect.left && event.clientX <= rect.right &&
      event.clientY >= rect.top && event.clientY <= rect.bottom;
    if (near) {
      clearTimeout(hoverCollapseTimer);
      if (!hoverActive) expandForHover();
    } else if (hoverActive && !pill.matches(':hover')) {
      collapseAfterHover();
    }
  };
  document.addEventListener('mousemove', hoverMove, { passive: true });
  (pill as HTMLElement & { __aquaHoverCleanup?: () => void }).__aquaHoverCleanup = () => {
    document.removeEventListener('mousemove', hoverMove);
  };
  if (platform === 'hackerrank') {
    hackerRankPill = pill;
    placeHackerRankPill(pill);
  } else {
    document.body.appendChild(pill);
    if (platform === 'leetcode') placeLeetCodePill(pill);
  }
  refreshFestivalPill(pill, true);
}

function placeEditorToolbarPill(pill: HTMLElement) {
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('button'));
  const submitBtn = buttons.find(b => b.offsetParent !== null && /^submit$/i.test((b.textContent || '').trim()));
  const row = submitBtn?.parentElement;
  if (submitBtn && row) {
    pill.dataset.placement = 'editor-toolbar';
    if (pill.nextElementSibling !== submitBtn) row.insertBefore(pill, submitBtn);
    return;
  }
  delete pill.dataset.placement;
  if (pill.parentElement !== document.body) document.body.appendChild(pill);
}

function setPillExpanded(pill: HTMLElement, expanded: boolean) {
  if (!pill.isConnected) return;
  if (!expanded) {
    pill.dataset.expanded = 'false';
    pill.style.removeProperty('--aqua-pill-expanded-width');
    return;
  }
  const label = pill.querySelector<HTMLElement>('#aqua-push-label');
  const status = pill.querySelector<HTMLElement>('#aqua-push-status');
  const logo = pill.querySelector<HTMLImageElement>('img');
  if (!(label?.textContent || '').trim() && !status?.textContent && !status?.childElementCount) {
    pill.dataset.expanded = 'false';
    pill.style.removeProperty('--aqua-pill-expanded-width');
    return;
  }
  // Measure the rendered message before opening the grid. This gives hover a
  // single complete target width instead of stepping through partial widths.
  const measure = document.createElement('canvas').getContext('2d');
  if (measure && label) measure.font = window.getComputedStyle(label).font;
  const messageWidth = Math.ceil(measure?.measureText(label?.textContent || '').width || label?.scrollWidth || 0);
  const accessoryWidth = pill.dataset.festival ? 28 : 0;
  const style = window.getComputedStyle(pill);
  const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
  const statusWidth = status?.textContent || status?.childElementCount ? (status?.scrollWidth || 0) + 11 : 6;
  const desired = messageWidth + statusWidth + (logo?.offsetWidth || 22) + padding + 10 + accessoryWidth;
  const toolbar = pill.dataset.placement === 'editor-toolbar' || pill.dataset.placement?.startsWith('hackerrank');
  const max = Math.max(96, Math.min(toolbar ? 280 : 380, window.innerWidth - 16, toolbar ? window.innerWidth * .38 : window.innerWidth * .8));
  pill.style.setProperty('--aqua-pill-expanded-width', `${Math.min(max, Math.max(72, desired))}px`);
  pill.dataset.expanded = 'true';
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
let reminderTimer: ReturnType<typeof setTimeout> | undefined;
let achievementTimer: ReturnType<typeof setTimeout> | undefined;
let achievementDelayTimer: ReturnType<typeof setTimeout> | undefined;
let achievementRetryTimer: ReturnType<typeof setTimeout> | undefined;
const solveHint = ENTRY_QUOTE;

type PendingAchievementEvent = {
  id: string;
  category: AchievementCategory;
  threshold: number;
  earnedAt?: number;
};

type ActiveAchievement = PendingAchievementEvent & {
  token: number;
  restore?: () => void;
};

let activeAchievement: ActiveAchievement | undefined;

function sendRuntimeMessage(message: unknown) {
  if (!chrome?.runtime?.id) return;
  try {
    chrome.runtime.sendMessage(message, () => { void chrome.runtime.lastError; });
  } catch {
    // The background worker may be restarting; the queued achievement stays pending.
  }
}

function releaseActiveAchievement() {
  clearTimeout(achievementTimer);
  achievementTimer = undefined;
  const current = activeAchievement;
  activeAchievement = undefined;
  if (current) sendRuntimeMessage({ type: 'RELEASE_ACHIEVEMENT', id: current.id });
}

function canRequestAchievement(pill: HTMLElement) {
  if (!pill.isConnected || document.visibilityState !== 'visible' || activeAchievement) return false;
  if (pill.dataset.recovery || pill.dataset.captureState === 'disabled') return false;
  const state = pill.dataset.state || '';
  return !['syncing', 'error', 'notice'].includes(state);
}

function scheduleAchievementRetry(restore?: () => void, token = currentRequest) {
  clearTimeout(achievementRetryTimer);
  achievementRetryTimer = setTimeout(() => {
    const pill = activePill();
    if (token !== currentRequest || !pill || !canRequestAchievement(pill)) return;
    void tryPresentAchievement(restore, token);
  }, 4000);
}

function settleAfterAchievement() {
  const pill = activePill();
  if (!pill || pill.dataset.state !== 'achievement') return;
  if (pill.dataset.captureState === 'disabled') {
    setAquaPushState('notice', 'Platform disabled');
    return;
  }
  const outcome = pill.dataset.entryVerification || 'unknown';
  if (outcome === 'solved') setAquaPushState('already-solved');
  else if (outcome === 'unsolved') setAquaPushState('hint', ENTRY_QUOTE);
  else setAquaPushState('idle');
}

function presentAchievement(event: PendingAchievementEvent, token: number, restore?: () => void) {
  const copy = achievementCopy(event);
  const active: ActiveAchievement = { ...event, token, restore };
  activeAchievement = active;
  setAquaPushState('achievement', copy.message, undefined, event);
  if (activeAchievement !== active) return;
  const duration = event.category === 'solution-milestone'
    ? ACHIEVEMENT_SOLUTION_DURATION_MS
    : ACHIEVEMENT_STREAK_DURATION_MS;
  clearTimeout(achievementTimer);
  achievementTimer = setTimeout(() => {
    if (activeAchievement !== active) return;
    const pill = activePill();
    if (!pill?.isConnected || pill.dataset.state !== 'achievement') {
      releaseActiveAchievement();
      return;
    }
    activeAchievement = undefined;
    achievementTimer = undefined;
    sendRuntimeMessage({ type: 'ACK_ACHIEVEMENT', id: event.id });
    void tryPresentAchievement(restore, token);
  }, duration);
}

function tryPresentAchievement(restore?: () => void, expectedToken = currentRequest) {
  clearTimeout(achievementRetryTimer);
  if (!chrome?.runtime?.id) return;
  const pill = activePill();
  if (!pill || !canRequestAchievement(pill)) return;
  try {
    chrome.runtime.sendMessage({ type: 'CLAIM_ACHIEVEMENT', visible: true }, (result?: {
      event?: PendingAchievementEvent;
      pending?: boolean;
      error?: string;
    }) => {
      if (chrome.runtime.lastError || result?.error) return;
      const current = activePill();
      const event = result?.event;
      if (!event) {
        if (expectedToken === currentRequest && current?.isConnected && !activeAchievement) {
          if (restore) restore();
          else settleAfterAchievement();
        }
        if (result?.pending && expectedToken === currentRequest) scheduleAchievementRetry(restore, expectedToken);
        return;
      }
      if (expectedToken !== currentRequest || !current || !canRequestAchievement(current)) {
        sendRuntimeMessage({ type: 'RELEASE_ACHIEVEMENT', id: event.id });
        if (result?.pending && expectedToken === currentRequest) scheduleAchievementRetry(restore, expectedToken);
        return;
      }
      presentAchievement(event, expectedToken, restore);
    });
  } catch {
    // Leave the record queued for the next visible coding surface.
  }
}

function setAquaPushState(
  state: 'syncing' | 'done' | 'already-solved' | 'error' | 'notice' | 'idle' | 'hint' | 'festival' | 'achievement',
  message?: string,
  recovery?: SyncRecovery,
  achievement?: Pick<PendingAchievementEvent, 'category'>,
) {
  const pill = activePill();
  const status = pill?.querySelector<HTMLElement>('#aqua-push-status');
  const label = pill?.querySelector<HTMLElement>('#aqua-push-label');
  if (!pill || !status || !label) return;

  if (state !== 'achievement') releaseActiveAchievement();
  if (state === 'syncing' || state === 'error' || state === 'notice' || state === 'achievement') {
    clearTimeout(achievementDelayTimer);
    achievementDelayTimer = undefined;
  }
  clearTimeout(resetTimer);
  clearTimeout(reminderTimer);

  // Deterministic problem-entry sequencing:
  // 1. If a festival is active and this visit has not yet shown its greeting,
  //    play the festival greeting before ordinary entry messages (Ready / Already Solved).
  const activeFestival = pill.dataset.festival;
  const greetingKey = currentProblem || location.pathname;
  if (
    activeFestival &&
    greetingKey &&
    greetedFestivalProblem !== `${activeFestival}:${greetingKey}` &&
    (state === 'hint' || state === 'already-solved') &&
    !recovery
  ) {
    if (pill.dataset.entryVerification !== 'solved') {
      pill.dataset.entryVerification = state === 'already-solved' ? 'solved' : 'unsolved';
    }
    pill.dataset.state = 'idle';
    refreshFestivalPill(pill, true);
    if (pill.dataset.state === 'festival') return;
  }

  // 2. Protect an active introductory festival greeting from being overwritten
  //    by ordinary entry messages. Functional states (syncing, done, error,
  //    urgent recovery) always interrupt immediately.
  if (
    pill.dataset.state === 'festival' &&
    (state === 'hint' || state === 'already-solved') &&
    !recovery &&
    festivalGreetingStartedAt > 0 &&
    Date.now() - festivalGreetingStartedAt < festivalGreetingDuration((pill.dataset.entryVerification || 'unknown') as EntryVerification)
  ) {
    return;
  }

  pill.dataset.state = state;
  if (state === 'achievement') pill.dataset.achievementCategory = achievement?.category || '';
  else delete pill.dataset.achievementCategory;
  if (recovery) pill.dataset.recovery = recovery;
  else delete pill.dataset.recovery;
  const messageText = shortPillMessage(message);
  const kind = recovery === 'github' ? 'auth-error' : recovery === 'repository' ? 'repo-error' :
    state === 'achievement' ? 'achievement' :
    state === 'syncing' ? 'syncing' : state === 'done' ? 'synced' : state === 'already-solved' ? 'already-solved' :
    state === 'festival' ? 'festival' :
    state === 'hint' ? motivationalKind(messageText) :
    /pending/i.test(messageText) ? 'pending' : /retry/i.test(messageText) ? 'retrying' : state === 'error' ? 'error' : 'ready';
  pill.dataset.kind = kind;
  pill.dataset.expanded = 'false';
  if (state === 'festival') {
    if (!festivalGreetingStartedAt) festivalGreetingStartedAt = Date.now();
    const outcome = (pill.dataset.entryVerification || 'unknown') as EntryVerification;
    const duration = festivalGreetingDuration(outcome);
    const remaining = Math.max(0, duration - (Date.now() - festivalGreetingStartedAt));
    clearTimeout(seasonalGreetingTimer);
    seasonalGreetingTimer = setTimeout(() => {
      if (pill.isConnected && pill.dataset.state === 'festival') {
        const outcome = (pill.dataset.entryVerification || 'unknown') as EntryVerification;
        if (pill.dataset.captureState === 'disabled') {
          setAquaPushState('notice', 'Platform disabled');
          return;
        }
        const next = stateAfterFestival(outcome);
        if (next === 'already-solved') setAquaPushState('already-solved');
        else setAquaPushState('hint', ENTRY_QUOTE);
      }
    }, remaining);
  }
  if (state !== 'idle' && state !== 'syncing' && state !== 'done' && state !== 'already-solved' && state !== 'festival' && state !== 'achievement') {
    resetTimer = setTimeout(() => {
      if (state === 'hint' && pill.isConnected) setAquaPushState('idle');
      else setPillExpanded(pill, false);
    }, state === 'hint' ? 2600 : 5000);
  }
  if (state === 'done' || state === 'already-solved') {
    resetTimer = setTimeout(() => {
      if (!pill.isConnected || pill.dataset.state !== state) return;
      setPillExpanded(pill, false);
      reminderTimer = setTimeout(() => {
        if (document.hidden || !pill.isConnected || pill.dataset.state !== state) return;
        setPillExpanded(pill, true);
        resetTimer = setTimeout(() => { if (pill.isConnected && pill.dataset.state === state) setPillExpanded(pill, false); }, 5000);
      }, 20_000);
    }, 5000);
  }
  pill.title = recovery ? `${message || ''} Click to open the Aqua page.` : message || '';
  pill.setAttribute('aria-label', `Aqua sync status: ${messageText || (state === 'idle' ? 'Ready' : state)}`);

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
    label.textContent = state === 'done' ? (message || 'Synced') : (message || 'Already solved');
    if (lastCommitUrl) pill.title = `${label.textContent} · Open on GitHub`;
  } else if (state === 'notice' || state === 'hint') {
    lastCommitUrl = '';
    const indicator = document.createElement('span');
    indicator.textContent = /pending/i.test(messageText) ? '🕒' : /retry/i.test(messageText) ? '↻' : /detect/i.test(messageText) ? '🔍' : '';
    indicator.setAttribute('aria-hidden', 'true');
    status.replaceChildren(indicator);
    label.textContent = messageText;
  } else if (state === 'festival') {
    lastCommitUrl = '';
    status.replaceChildren();
    label.textContent = messageText;
  } else if (state === 'achievement') {
    lastCommitUrl = '';
    const indicator = document.createElement('span');
    indicator.textContent = achievement?.category === 'streak-milestone' ? '🔥' : '🏆';
    indicator.setAttribute('aria-hidden', 'true');
    status.replaceChildren(indicator);
    label.textContent = messageText;
  } else if (state === 'error') {
    lastCommitUrl = '';
    const cross = document.createElement('span');
    cross.style.cssText = 'font-weight:800;font-size:15px';
    cross.textContent = recovery ? '⚠️' : '✕';
    status.replaceChildren(cross);
    label.textContent = shortPillMessage(message) || 'Sync failed';
  } else {
    lastCommitUrl = '';
    status.replaceChildren();
    label.textContent = state === 'idle' ? 'Ready' : '';
  }
  setPillExpanded(pill, state !== 'idle');
}

function shortPillMessage(message?: string) {
  if (message?.startsWith('Repository or branch unavailable')) return 'Fix repository';
  if (message?.startsWith('GitHub sign-in expired') || message?.includes('GitHub connection interrupted') || message?.includes('rejected the saved sign-in')) return 'Reconnect GitHub';
  if (message?.includes('Auto-sync off')) return 'Pending sync';
  if (message?.includes('retry')) return 'Retrying…';
  return message || '';
}

type SyncResponse = {
  status?: SyncRecord['status'] | 'disabled' | 'paused';
  commitUrl?: string;
  reason?: 'already-solved' | 'path-in-use';
  outcome?: SyncOutcomeCode;
  recoveryClass?: SyncRecoveryClass;
  error?: string;
  recovery?: SyncRecovery;
};

const adapters: PlatformAdapter[] = [
  new LeetCodeAdapter(),
  new GeeksforGeeksAdapter(),
  new CodeChefAdapter(),
  new HackerRankAdapter(),
  new Code360Adapter(),
  new TakeYouForwardAdapter(),
  new NeetCodeAdapter(),
  new CodeforcesAdapter(),
];

let currentAdapter: PlatformAdapter | undefined;
let currentProblem: string | undefined;
let cleanup: (() => void) | undefined;
let statusCleanup: (() => void) | undefined;
let currentRequest = 0;
let currentRoute = routeSignature(location);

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
      pill.dataset.entryVerification = 'solved';
      if (pill.dataset.state === 'festival') {
        // Solved status may arrive after the greeting began. Shorten the
        // existing greeting deadline without restarting or re-expanding it.
        setAquaPushState('festival', pill.querySelector<HTMLElement>('#aqua-push-label')?.textContent || '');
        return;
      }
      if (pill.dataset.state === 'achievement') return;
      setAquaPushState('already-solved');
    } else {
      pill.dataset.unsolved = 'true';
      pill.dataset.entryVerification = 'unsolved';
      if (pill.dataset.state === 'festival') {
        setAquaPushState('festival', pill.querySelector<HTMLElement>('#aqua-push-label')?.textContent || '');
        return;
      }
      if (pill.dataset.state === 'achievement') return;
      setAquaPushState('hint', solveHint);
    }
  });
}

let captureRequest = 0;
// Prevent a burst of LeetCode DOM mutations while GET_CAPTURE_STATE is still
// resolving from issuing repeated remount requests. Mounting a new pill clears
// this token so a later genuine detachment can be repaired.
let leetcodeRepairRequest = -1;

function updateMount(force = false) {
  const active = adapters.find(adapter => adapter.isPage());
  const problem = problemKey();
  const route = routeSignature(location);
  if (!force && currentAdapter === active && currentProblem === problem) return;

  // A real problem change starts a new logical visit. Query/hash churn and
  // DOM remounts keep the same key, so they cannot replay the greeting.
  const problemChanged = isNewLogicalProblem({
    previousProblem: currentProblem,
    nextProblem: problem,
    previousPlatform: currentAdapter?.platform,
    nextPlatform: active?.platform,
  });
  // Query/hash changes are navigation signals for placement, but are not a
  // new problem visit. Do not replay seasonal greetings or tear down a live
  // submission observer merely because LeetCode changed an in-page route.
  if (problemChanged) greetedFestivalProblem = '';

  cleanup?.();
  statusCleanup?.();
  cleanup = undefined;
  statusCleanup = undefined;
  currentAdapter = active;
  currentProblem = problem;
  currentRoute = route;
  currentRequest++;
  lastCommitUrl = '';
  const oldPill = activePill();
  (oldPill as (HTMLElement & { __aquaHoverCleanup?: () => void }) | undefined)?.__aquaHoverCleanup?.();
  oldPill?.remove();
  hackerRankPill = undefined;
  clearTimeout(seasonalTimer);
  clearTimeout(seasonalGreetingTimer);
  clearTimeout(hoverExpandTimer);
  clearTimeout(hoverCollapseTimer);
  clearTimeout(achievementTimer);
  clearTimeout(achievementDelayTimer);
  clearTimeout(achievementRetryTimer);
  releaseActiveAchievement();
  achievementTimer = undefined;
  achievementDelayTimer = undefined;
  achievementRetryTimer = undefined;
  seasonalTimer = undefined;
  seasonalBoundaryAt = undefined;
  seasonalGreetingTimer = undefined;
  festivalGreetingStartedAt = 0;
  hoverExpandTimer = undefined;
  hoverCollapseTimer = undefined;
  document.getElementById('aqua-push-style')?.remove();
  const request = ++captureRequest;
  if (!active) {
    const passive = passivePlatform();
    if (passive) {
      currentProblem = location.pathname;
      mountAquaPushPill(passive);
    }
    return;
  }
  if (!chrome.runtime?.id) return;
  if (active.isStatusPage?.()) {
    statusCleanup = active.observeStatus?.((candidates: CodeforcesStatusCandidate[]) => {
      chrome.runtime.sendMessage({ type: 'CODEFORCES_STATUS', candidates }, () => { void chrome.runtime.lastError; });
    });
    return;
  }
  // The pill is a platform affordance, not a sync-permission indicator. Mount
  // it even when setup is incomplete or this platform is not enabled yet so
  // the seasonal greeting and current repository status remain visible. The
  // background still validates settings before accepting any submission.
  chrome.runtime.sendMessage({ type: 'GET_CAPTURE_STATE' }, (reply?: { enabled?: boolean; destinationKey?: string }) => {
    const failed = Boolean(chrome.runtime.lastError);
    if (!isCurrentLifecycleRequest({ request, currentRequest: captureRequest, route, currentRoute }) || problemKey() !== problem) return;
    // A service-worker restart or transient runtime failure must not make the
    // pill disappear. Mount the affordance with a safe fallback state and let
    // the normal retry/recovery action handle the unavailable background.
    mountCapture(active, problem, failed ? undefined : reply?.destinationKey);
    pillCaptureState(reply?.enabled === false ? 'disabled' : failed ? 'unknown' : 'enabled');
    const currentState = activePill()?.dataset.state;
    if (reply?.enabled === false && currentState !== 'festival' && currentState !== 'achievement') {
      setAquaPushState('notice', 'Platform disabled');
    }
    if (failed) {
      // A transient worker failure is actionable, but a disabled platform is
      // not a presentation failure. In particular, do not overwrite a
      // festival greeting immediately after mounting the shared pill. The
      // submission path still enforces the platform setting.
      if (currentState !== 'festival' && currentState !== 'achievement') setAquaPushState('notice', 'Connection unavailable');
    }
  });
}

function pillCaptureState(state: 'enabled' | 'disabled' | 'unknown') {
  const pill = activePill();
  if (pill) pill.dataset.captureState = state;
}

function mountCapture(active: PlatformAdapter, problem: string, destinationKey?: string) {
  mountAquaPushPill(active.platform, () => {
    const pill = activePill();
    const target = pill?.dataset.recovery;
    if (target === 'github' || target === 'repository') {
      chrome.runtime.sendMessage({ type: 'OPEN_SYNC_RECOVERY', target }, () => { void chrome.runtime.lastError; });
    } else if (lastCommitUrl) window.open(lastCommitUrl, '_blank', 'noopener');
    else if (pill?.dataset.state === 'idle' || pill?.dataset.state === 'notice') {
      if (pill.dataset.captureState === 'disabled') setAquaPushState('notice', 'Platform disabled');
      else if (pill.dataset.state === 'idle' && canShowMotivationalQuote(pill.dataset.captureState as 'enabled' | 'disabled' | 'unknown' || 'unknown')) setAquaPushState('hint', IDLE_CLICK_QUOTE);
      else if (pill.dataset.unsolved === 'true') setAquaPushState('hint', ENTRY_QUOTE);
      else checkCurrentProblem(true);
    }
  });
  checkCurrentProblem();
  void tryPresentAchievement();

  if (active.observeCapture) {
    cleanup = active.observeCapture((pending: CodeforcesPendingSubmission) => new Promise(resolve => {
      chrome.runtime.sendMessage({ type: 'CODEFORCES_CAPTURED', pending }, (result?: SyncResponse) => {
        const disconnected = chrome.runtime.lastError;
        if (disconnected || result?.error) setAquaPushState('error', result?.error || 'Could not save Codeforces submission', result?.recovery);
        else setAquaPushState('notice', 'Waiting for verdict');
        resolve(result);
      });
    }), () => setAquaPushState('error', 'Could not read the full editor'));
    return;
  }
  cleanup = active.observe(submission => {
    const request = ++currentRequest;
    const requestProblem = problem;
    // Query/hash changes are normal SPA transitions on the same problem. Use
    // the logical problem identity here so a late GitHub response is ignored
    // only after the user actually navigates to another problem/platform.
    const isCurrent = () => currentRequest === request && active.isPage() && problemKey() === requestProblem;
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
        case 'success': {
          lastCommitUrl = result.commitUrl || '';
          const reason = result.reason as string | undefined;
          const opLabel = reason === 'updated'
            ? 'Solution updated'
            : reason === 'new-language'
              ? 'New language synced'
              : 'Synced';
          setAquaPushState('done', opLabel);
          clearTimeout(achievementDelayTimer);
          const opToken = request;
          achievementDelayTimer = setTimeout(() => {
            const current = activePill();
            if (currentRequest !== opToken || !current?.isConnected || !['done', 'already-solved'].includes(current.dataset.state || '')) return;
            void tryPresentAchievement(() => {
              const pill = activePill();
              if (currentRequest === opToken && pill?.isConnected && !activeAchievement &&
                  !['syncing', 'error', 'notice', 'done'].includes(pill.dataset.state || '')) {
                setAquaPushState('done', opLabel);
              }
            }, opToken);
          }, SYNCED_BEFORE_ACHIEVEMENT_MS);
          break;
        }
        case 'disabled': setAquaPushState('notice', 'Platform disabled'); break;
        case 'paused': setAquaPushState('notice', 'Auto-sync off'); break;
        case 'skipped': {
          lastCommitUrl = result.commitUrl || '';
          const skipReason = result.reason as string | undefined;
          const skippedLabel = skipReason === 'path-in-use'
            ? 'File already exists'
            : skipReason === 'already-synced'
              ? 'Already synced'
              : 'Already solved';
          setAquaPushState('already-solved', skippedLabel);
          break;
        }
        default: setAquaPushState('error', 'Sync not confirmed');
      }
    });
  }, () => {
    if (activePill()?.dataset.state === 'already-solved') return;
    currentRequest++;
    setAquaPushState('error', 'Could not read the full editor');
  });
}

// Track the complete client-side route. Several supported platforms keep the
// pathname stable while switching problems (query/hash state or an in-place
// SPA navigation), so pathname-only checks can leave the pill attached to the
// previous problem or fail to mount it at all.
let lastRoute = `${location.pathname}${location.search}${location.hash}`;
function updateOnNavigation() {
  const route = routeSignature(location);
  const routeChanged = lastRoute !== route;
  const pill = activePill();
  const platform = currentAdapter?.platform;
  const nextAdapter = adapters.find(adapter => adapter.isPage());
  const nextProblem = problemKey();
  const logicalProblemChanged = isNewLogicalProblem({
    previousProblem: currentProblem,
    nextProblem,
    previousPlatform: platform,
    nextPlatform: nextAdapter?.platform,
  }) || (!currentAdapter && Boolean(nextAdapter));
  if (pill) refreshFestivalPill(pill, false);
  if (pill && platform === 'leetcode') placeLeetCodePill(pill);
  const replacedHeader = platform === 'leetcode' && cleanup && !pill;
  const newlyMatched = !currentAdapter && adapters.some(adapter => adapter.isPage());
  const pillMissing = !pill && Boolean(currentAdapter || passivePlatform());
  // LeetCode changes query/hash state during editor, result and discussion
  // transitions. Those are route notifications, not new problem visits; keep
  // the observer alive so a pending accepted submission can finish.
  if (!shouldRemountPill({
    routeChanged: routeChanged && logicalProblemChanged,
    replacedHeader: Boolean(replacedHeader),
    newlyMatched,
    pillMissing,
  })) {
    lastRoute = route;
    currentRoute = route;
    return;
  }
  lastRoute = route;
  updateMount((routeChanged && logicalProblemChanged) || Boolean(replacedHeader) || pillMissing);
}

updateMount();
chrome.runtime.onMessage.addListener((message, sender) => {
  if (sender.id === chrome.runtime.id && message?.type === 'AQUA_CAPTURE_CHANGED') updateMount(true);
});
window.addEventListener('popstate', updateOnNavigation);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') {
    if (activeAchievement) {
      clearTimeout(achievementTimer);
      releaseActiveAchievement();
      const pill = activePill();
      if (pill?.isConnected && pill.dataset.state === 'achievement') setAquaPushState('idle');
    }
    return;
  }
  // Restoring a suspended tab can replace the native editor without changing
  // the URL. Rebuild observers and the pill only when it is missing/detached
  // so an in-flight submission attempt is never cancelled on tab switch.
  const pill = activePill();
  if (!pill || !pill.isConnected || !cleanup) updateMount(true);
});
window.addEventListener('pageshow', () => {
  const pill = activePill();
  if (!pill || !pill.isConnected || !cleanup) updateMount(true);
});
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
  // LeetCode replaces its editor/header subtree during SPA updates without
  // changing the URL. If that subtree owned the pill, it becomes detached and
  // remains missing until a reload unless we observe the replacement.
  const scheduleLeetCodeRepair = createTrailingFrameScheduler(() => {
    const route = routeSignature(location);
    const pill = activePill();
    const needsRepair = shouldRepairDetachedPill({
      routeChanged: lastRoute !== route,
      pillPresent: Boolean(pill),
      pillConnected: Boolean(pill?.isConnected),
    });
    if (needsRepair && leetcodeRepairRequest !== captureRequest) {
      updateOnNavigation();
      leetcodeRepairRequest = captureRequest;
    }
  });
  new MutationObserver(() => {
    const pill = activePill();
    if (!pill || !pill.isConnected) scheduleLeetCodeRepair();
  }).observe(document.documentElement, { childList: true, subtree: true });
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
    const route = `${location.pathname}${location.search}${location.hash}`;
    if (lastRoute !== route || hackerRankLayoutChanged(records)) schedulePlacement();
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'aria-hidden'] });
} else {
  const scheduleNavigation = createTrailingFrameScheduler(updateOnNavigation);
  new MutationObserver(scheduleNavigation).observe(document.documentElement, { childList: true, subtree: true });
}
