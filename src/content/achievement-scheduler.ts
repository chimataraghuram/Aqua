/**
 * Presentation-only achievement arbitration. Canonical milestone/streak
 * calculations stay in the sync/progress layer; this module only queues an
 * earned event, claims it for one visible tab, and acknowledges presentation.
 */
import {
  achievementId,
  claimAchievement,
  earnedAchievementEvents,
  releaseAchievement,
  acknowledgeAchievement,
  recoverAchievements,
  type AchievementCategory,
  type AchievementEvent,
  type StoredAchievement,
  type PresentationState,
} from '../shared/achievements';

export {
  achievementId,
  earnedAchievementEvents,
  type AchievementCategory,
  type AchievementEvent,
  type StoredAchievement,
  type PresentationState,
};

export interface AchievementStore {
  read: () => StoredAchievement[];
  write: (items: StoredAchievement[]) => void;
}

const MAX_QUEUE = 40;

export function createAchievementStore(storage: Storage = globalThis.localStorage, key = 'aqua.achievement.queue'): AchievementStore {
  return {
    read: () => {
      try {
        const items = JSON.parse(storage.getItem(key) || '[]');
        return Array.isArray(items) ? items as StoredAchievement[] : [];
      } catch { return []; }
    },
    write: items => { try { storage.setItem(key, JSON.stringify(items)); } catch { /* private mode */ } },
  };
}

export class AchievementScheduler {
  constructor(private readonly store: AchievementStore, private readonly tabId: string) {}

  enqueue(events: readonly AchievementEvent[]): void {
    const current = this.store.read();
    const known = new Set(current.map(item => item.id));
    const fresh: StoredAchievement[] = [];
    for (const event of events) {
      if (!event.id || known.has(event.id)) continue;
      known.add(event.id);
      fresh.push({ ...event, state: 'queued' });
    }
    const next = [...current, ...fresh]
      .sort((a, b) => (a.earnedAt ?? Infinity) - (b.earnedAt ?? Infinity) || a.id.localeCompare(b.id))
      .slice(0, MAX_QUEUE);
    this.store.write(next);
  }

  claim(now = Date.now(), visible = true): StoredAchievement | undefined {
    const result = claimAchievement(this.store.read(), this.tabId, now, visible);
    this.store.write(result.records);
    return result.event;
  }

  acknowledge(id: string): void {
    this.store.write(acknowledgeAchievement(this.store.read(), id, this.tabId));
  }

  release(id: string): void {
    this.store.write(releaseAchievement(this.store.read(), id, this.tabId));
  }

  recover(now = Date.now()): void {
    this.store.write(recoverAchievements(this.store.read(), now));
  }
}
