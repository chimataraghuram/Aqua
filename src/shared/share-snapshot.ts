export const AQUA_SHARE_BASE_URL = 'https://techboy.bbroot.com/aqua/share';
export const AQUA_SHARE_BACKUP_URL = 'https://techboy.us.ci/aqua/share';
export const AQUA_SHARE_SCHEMA_VERSION = 1;

export type ShareGoalType = 'solution' | 'streak';
export interface AquaShareSnapshot {
  v: 1;
  u: string;
  p: number;
  s: number;
  b: number;
  g: { t: ShareGoalType; n: number };
  d: string;
}

const USERNAME = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const safeInt = (value: number, max = 10_000_000) => Number.isInteger(value) && value >= 0 && value <= max ? value : 0;
const isNonNegativeInt = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0;

export function createAquaShareSnapshot(input: { login: string; solved: number; currentStreak: number; longestStreak: number; milestone?: number; date?: string }): AquaShareSnapshot {
  const login = input.login.trim().replace(/^@+/, '');
  if (!USERNAME.test(login)) throw new Error('Invalid GitHub username');
  const solved = safeInt(input.solved);
  const currentStreak = safeInt(input.currentStreak, 100_000);
  const longestStreak = safeInt(input.longestStreak, 100_000);
  const date = input.date && DATE.test(input.date) ? input.date : new Date().toISOString().slice(0, 10);
  const nextSolution = safeInt(input.milestone ?? 0);
  const goal = currentStreak === 0
    ? { t: 'streak' as const, n: 1 }
    : { t: 'solution' as const, n: nextSolution || Math.max(1, solved + 1) };
  return { v: 1, u: login, p: solved, s: currentStreak, b: longestStreak, g: goal, d: date };
}

export function encodeAquaShareSnapshot(snapshot: AquaShareSnapshot): string {
  const json = JSON.stringify(snapshot);
  const bytes = new TextEncoder().encode(json);
  let binary = ''; for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeAquaShareSnapshot(encoded: string): AquaShareSnapshot | null {
  if (!encoded || encoded.length > 2048 || !/^[A-Za-z0-9_-]+$/.test(encoded)) return null;
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - encoded.length % 4) % 4);
    const binary = atob(padded); const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Partial<AquaShareSnapshot>;
    const p = parsed.p; const s = parsed.s; const b = parsed.b; const goal = parsed.g; const username = parsed.u; const day = parsed.d;
    if (parsed.v !== 1 || typeof username !== 'string' || !USERNAME.test(username) ||
      !isNonNegativeInt(p) || !isNonNegativeInt(s) || !isNonNegativeInt(b) ||
      !goal || (goal.t !== 'solution' && goal.t !== 'streak') || !isNonNegativeInt(goal.n) ||
      !DATE.test(day || '')) return null;
    return { v: 1, u: username, p, s, b, g: { t: goal.t, n: goal.n }, d: day! };
  } catch { return null; }
}

export function buildAquaShareUrl(input: Parameters<typeof createAquaShareSnapshot>[0], base = AQUA_SHARE_BASE_URL): string {
  const snapshot = createAquaShareSnapshot(input);
  return `${base}#${encodeAquaShareSnapshot(snapshot)}`;
}
