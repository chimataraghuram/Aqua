// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { AchievementGallery } from '../src/frontend/components/AchievementExperience';
import type { StoredAchievement } from '../src/shared/achievements';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const record = (category: StoredAchievement['category'], threshold: number): StoredAchievement => ({
  id: `tester:repo/main:${category}:${threshold}`, account: 'tester', scope: 'repo/main', category, threshold,
  earnedAt: Date.UTC(2027, 0, 5, 12), state: 'presented', baseline: true,
});

describe('achievement gallery and cinematic badge viewer', () => {
  let root: Root | undefined;
  let container: HTMLDivElement | undefined;
  afterEach(async () => {
    if (root) await act(async () => root?.unmount());
    root = undefined;
    container?.remove();
  });

  it('shows all earned badges and only the next unearned badge per category with live progress', async () => {
    container = document.createElement('div');
    root = createRoot(container);
    await act(async () => root?.render(<AchievementGallery solved={40} codingDays={0} userName="Aqua learner" records={[record('solution-milestone', 5), record('solution-milestone', 25)]} />));
    const markup = container.innerHTML;
    expect(markup).toContain('5 Problems Solved');
    expect(markup).toContain('25 Problems Solved');
    expect(markup).toContain('50 Problems Solved');
    expect(markup).toContain('80%');
    expect(markup).not.toContain('100 Problems Solved');
    expect(markup).toContain('5 Coding Days');
    expect(markup).not.toContain('25 Coding Days');
    expect(markup).toContain('Keep going to unlock more achievements.');
  });

  it('opens an earned badge with the real earned date and accessible rotation, flip and close controls', async () => {
    container = document.createElement('div');
    root = createRoot(container);
    const restoreFocus = document.createElement('button');
    container.append(restoreFocus);
    await act(async () => root?.render(<AchievementGallery solved={5} codingDays={5} userName="Verified learner" records={[record('solution-milestone', 5)]} />));
    const badge = container.querySelector<HTMLButtonElement>('.aqua-achievement-tile.is-earned');
    expect(badge).toBeTruthy();
    await act(async () => badge?.click());
    expect(container.querySelector('[role="dialog"]')).toBeTruthy();
    expect(container.textContent).toContain('Verified learner');
    expect(container.textContent).toContain('Jan 5, 2027');
    expect(container.querySelector('.aqua-achievement-rotator.is-rotating')).toBeTruthy();
    const pause = Array.from(container.querySelectorAll('button')).find(button => button.textContent === 'Pause rotation');
    await act(async () => pause?.click());
    expect(container.querySelector('.aqua-achievement-rotator.is-rotating')).toBeNull();
    const flip = Array.from(container.querySelectorAll('button')).find(button => button.textContent === 'Flip badge');
    await act(async () => flip?.click());
    expect(container.querySelector('.aqua-achievement-rotator.is-manual.is-back')).toBeTruthy();
    const close = container.querySelector<HTMLButtonElement>('[aria-label="Close achievement viewer"]');
    await act(async () => close?.click());
    expect(container.querySelector('[role="dialog"]')).toBeNull();
  });
});
