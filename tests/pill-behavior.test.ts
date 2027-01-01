import { describe, expect, it } from 'vitest';
import { canShowMotivationalQuote, ENTRY_QUOTE, IDLE_CLICK_QUOTE, festivalGreetingDuration, festivalPresentationSequence, motivationalKind, stateAfterFestival } from '../src/content/pill-behavior';

describe('shared pill behaviour', () => {
  it('uses the approved quotations and non-alert colour categories', () => {
    expect(ENTRY_QUOTE).toBe('Ready when you are. 👍');
    expect(IDLE_CLICK_QUOTE).toBe("Focus on solving. I'll handle the sync. 🤝");
    expect(motivationalKind(ENTRY_QUOTE)).toBe('entry-hint');
    expect(motivationalKind(IDLE_CLICK_QUOTE)).toBe('idle-hint');
  });

  it.each([
    ['solved', 'already-solved'],
    ['unsolved', 'hint'],
    ['unknown', 'idle'],
  ] as const)('prioritises verified state after festival: %s -> %s', (outcome, expected) => {
    expect(stateAfterFestival(outcome)).toBe(expected);
  });

  it('never promises automatic sync while capture is disabled', () => {
    expect(canShowMotivationalQuote('enabled')).toBe(true);
    expect(canShowMotivationalQuote('unknown')).toBe(true);
    expect(canShowMotivationalQuote('disabled')).toBe(false);
  });

  it.each([
    ['solved', ['festival', 'already-solved'], 1800],
    ['unsolved', ['festival', 'hint', 'idle'], 3500],
    ['unknown', ['festival', 'idle'], 3500],
  ] as const)('keeps the ordered festival entry sequence for %s', (outcome, sequence, duration) => {
    expect(festivalPresentationSequence(outcome)).toEqual(sequence);
    expect(festivalGreetingDuration(outcome)).toBe(duration);
  });
});
