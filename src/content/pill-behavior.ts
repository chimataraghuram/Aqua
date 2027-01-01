export const ENTRY_QUOTE = 'Ready when you are. 👍';
export const IDLE_CLICK_QUOTE = "Focus on solving. I'll handle the sync. 🤝";

export type EntryVerification = 'solved' | 'unsolved' | 'unknown';
export type CapturePresentation = 'enabled' | 'disabled' | 'unknown';

export function motivationalKind(message: string | undefined): 'entry-hint' | 'idle-hint' {
  return message === ENTRY_QUOTE ? 'entry-hint' : 'idle-hint';
}

export function canShowMotivationalQuote(capture: CapturePresentation): boolean {
  return capture !== 'disabled';
}

export function stateAfterFestival(outcome: EntryVerification): 'already-solved' | 'hint' | 'idle' {
  if (outcome === 'solved') return 'already-solved';
  if (outcome === 'unsolved') return 'hint';
  return 'idle';
}

export function festivalGreetingDuration(outcome: EntryVerification): number {
  return outcome === 'solved' ? 1800 : 3500;
}

export function festivalPresentationSequence(outcome: EntryVerification): readonly string[] {
  if (outcome === 'solved') return ['festival', 'already-solved'];
  if (outcome === 'unsolved') return ['festival', 'hint', 'idle'];
  return ['festival', 'idle'];
}
