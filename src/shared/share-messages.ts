import { PROBLEM_MILESTONE_TIERS } from './readme-theme';

export const AQUA_WEBSITE_URL = 'https://techboy.bbroot.com/';
export const AQUA_STORE_URL = 'https://chromewebstore.google.com/detail/aqua-by-techboy/ihemjdjhpfjjmemggbpdpiajijhaonbi';

export interface ShareSnapshot {
  login?: string;
  solved: number;
  currentStreak: number;
  longestStreak: number;
  milestone?: number;
  shareUrl?: string;
}

export function getNextSolutionMilestone(solved: number): number | undefined {
  const safeSolved = Math.max(0, Math.floor(Number.isFinite(solved) ? solved : 0));
  return PROBLEM_MILESTONE_TIERS.find(tier => tier > safeSolved);
}

export function formatDays(days: number): string {
  const n = Math.max(0, Math.floor(Number.isFinite(days) ? days : 0));
  return `${n} ${n === 1 ? 'day' : 'days'}`;
}

export function formatMilestoneLabel(solved: number): string {
  const next = getNextSolutionMilestone(solved);
  if (!next) return 'All current milestones reached';
  return next === 1 ? 'Solve your first problem' : `Solve ${next.toLocaleString()} problems`;
}

export function formatNextGoal(solved: number, currentStreak: number): string {
  const streak = Math.max(0, Math.floor(Number.isFinite(currentStreak) ? currentStreak : 0));
  if (streak === 0) return 'Start your 1-day streak';
  return formatMilestoneLabel(solved);
}

export function getGitHubProfileUrl(login?: string): string {
  const clean = (login ?? '').trim().replace(/^@+/, '');
  return clean ? `https://github.com/${encodeURIComponent(clean)}` : 'https://github.com/';
}

export function buildLinkedInCaption(snapshot: ShareSnapshot): string {
  const streak = formatDays(snapshot.currentStreak);
  const solved = Math.max(0, Math.floor(Number.isFinite(snapshot.solved) ? snapshot.solved : 0));
  const best = formatDays(snapshot.longestStreak);
  const nextGoal = formatNextGoal(solved, snapshot.currentStreak);
  const profileUrl = getGitHubProfileUrl(snapshot.login);
  const extraShareLine = snapshot.shareUrl ? `\n${snapshot.shareUrl}\n` : '\n';

  return [
    '🚀 Building consistency, one coding problem at a time!',
    '',
    "Here's an update on my coding journey:",
    '',
    `🔥 Current streak: ${streak}`,
    `💻 Problems solved: ${solved}`,
    `🏆 Best streak: ${best}`,
    `🎯 Next goal: ${nextGoal}`,
    '',
    "I've been using Aqua, a free browser extension that automatically syncs my accepted coding solutions to GitHub.",
    '',
    'It helps me focus more on learning and problem-solving instead of manually managing repositories.',
    '',
    'Every problem solved is another step forward.',
    '',
    "Let's learn, grow and code together!",
    '',
    `👨‍💻 My GitHub: ${profileUrl}`,
    '',
    `🌊 Get Aqua for free: ${AQUA_STORE_URL}`,
    extraShareLine + 'Solve More. Code More. Manage Less.',
    '',
    '#Aqua #CodingJourney #GitHub #ProblemSolving #Consistency #DeveloperCommunity',
  ].join('\n');
}

export function buildWhatsAppMessage(snapshot: ShareSnapshot): string {
  const streak = formatDays(snapshot.currentStreak);
  const solved = Math.max(0, Math.floor(Number.isFinite(snapshot.solved) ? snapshot.solved : 0));
  const best = formatDays(snapshot.longestStreak);
  const nextGoal = formatNextGoal(solved, snapshot.currentStreak);
  const profileUrl = getGitHubProfileUrl(snapshot.login);

  const lines = [
    'Hey! 👋 Check out my coding journey!',
    '',
    `🔥 Current streak: ${streak}`,
    `💻 Problems solved: ${solved}`,
    `🏆 Best streak: ${best}`,
    `🎯 Next goal: ${nextGoal}`,
    '',
    "I'm using an extension called Aqua that automatically saves my accepted coding solutions to GitHub.",
    '',
    "It's completely free, ad-free and tracker-free! 🌊",
    '',
    "Let's code and grow together! 🤝",
    '',
    '👨‍💻 My GitHub:',
    profileUrl,
    '',
    '🌊 Try Aqua for free:',
    AQUA_STORE_URL,
    '',
    'Solve More. Code More. Manage Less.',
  ];
  if (snapshot.shareUrl) {
    lines.push('', snapshot.shareUrl);
  }
  return lines.join('\n');
}

export function buildWhatsAppShareUrl(snapshot: ShareSnapshot): string {
  const url = new URL('https://wa.me/');
  url.searchParams.set('text', buildWhatsAppMessage(snapshot));
  return url.toString();
}

export function buildLinkedInShareUrl(caption?: string): string {
  if (caption) {
    const url = new URL('https://www.linkedin.com/feed/');
    url.searchParams.set('shareActive', 'true');
    url.searchParams.set('text', caption);
    return url.toString();
  }
  const url = new URL('https://www.linkedin.com/sharing/share-offsite/');
  url.searchParams.set('url', AQUA_WEBSITE_URL);
  return url.toString();
}
