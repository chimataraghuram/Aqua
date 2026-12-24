/**
 * End-of-day urgency for the daily streak reminder.
 *
 * The warning is only relevant during the final hours before local midnight,
 * when an unsolved day is about to break the streak. Using local time keeps
 * the boundary aligned with the local-date streak calculation in the popup.
 */
export const END_OF_DAY_URGENCY_START_HOUR = 22;

export function isEndOfDayUrgency(now: Date = new Date()): boolean {
  return now.getHours() >= END_OF_DAY_URGENCY_START_HOUR;
}
