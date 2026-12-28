import { describe, expect, it } from 'vitest';
import {
  AQUA_STORE_URL,
  AQUA_WEBSITE_URL,
  buildLinkedInCaption,
  buildLinkedInShareUrl,
  buildWhatsAppMessage,
  buildWhatsAppShareUrl,
  formatDays,
  formatMilestoneLabel,
  formatNextGoal,
  getGitHubProfileUrl,
  getNextSolutionMilestone,
} from '../src/shared/share-messages';

describe('share-messages', () => {
  it('formats singular and plural day counts', () => {
    expect(formatDays(0)).toBe('0 days');
    expect(formatDays(1)).toBe('1 day');
    expect(formatDays(7)).toBe('7 days');
  });

  it('prioritises Start your 1-day streak for zero-day streak', () => {
    expect(formatNextGoal(0, 0)).toBe('Start your 1-day streak');
    expect(formatNextGoal(158, 7)).toBe('Solve 250 problems');
    expect(getNextSolutionMilestone(0)).toBe(1);
    expect(formatMilestoneLabel(0)).toBe('Solve your first problem');
  });

  it('builds LinkedIn caption for zero-progress user', () => {
    const caption = buildLinkedInCaption({
      login: 'newcoder',
      solved: 0,
      currentStreak: 0,
      longestStreak: 0,
    });
    expect(caption).toContain('Current streak: 0 days');
    expect(caption).toContain('Next goal: Start your 1-day streak');
    expect(caption).toContain('https://github.com/newcoder');
    expect(caption).toContain(AQUA_STORE_URL);
  });

  it('builds LinkedIn caption for active streak and earned milestone', () => {
    const caption = buildLinkedInCaption({
      login: 'chimataraghuram',
      solved: 158,
      currentStreak: 7,
      longestStreak: 7,
      milestone: 100,
    });
    expect(caption).toContain('Current streak: 7 days');
    expect(caption).toContain('Problems solved: 158');
    expect(caption).toContain('Next goal: Solve 250 problems');
  });

  it('handles missing profile data and special characters safely', () => {
    expect(getGitHubProfileUrl(undefined)).toBe('https://github.com/');
    expect(getGitHubProfileUrl('@@user name')).toBe('https://github.com/user%20name');
  });

  it('round-trips WhatsApp URLSearchParams text parameter exactly once', () => {
    const snapshot = {
      login: 'chimataraghuram',
      solved: 158,
      currentStreak: 7,
      longestStreak: 7,
    };
    const expected = buildWhatsAppMessage(snapshot);
    const url = buildWhatsAppShareUrl(snapshot);
    expect(new URL(url).searchParams.get('text')).toBe(expected);
  });

  it('builds LinkedIn composer URL with caption when provided', () => {
    const caption = 'Test caption';
    const url = new URL(buildLinkedInShareUrl(caption));
    expect(url.origin + url.pathname).toBe('https://www.linkedin.com/feed/');
    expect(url.searchParams.get('shareActive')).toBe('true');
    expect(url.searchParams.get('text')).toBe(caption);
  });
});
