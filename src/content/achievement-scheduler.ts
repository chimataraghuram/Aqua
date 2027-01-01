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

const MAX_QUEUE = 8;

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
    const highest = new Map<string, AchievementEvent>();
    for (const event of events) {
      if (!event.id || known.has(event.id)) continue;
      known.add(event.id);
      const key = `${event.account}:${event.scope}:${event.category}`;
      const previous = highest.get(key);
      if (!previous || event.threshold > previous.threshold) highest.set(key, event);
    }
    const added = new Set<string>();
    for (const event of events) {
      if (!event.id || added.has(event.id) || !highest.has(`${event.account}:${event.scope}:${event.category}`)) continue;
      const key = `${event.account}:${event.scope}:${event.category}`;
      if (highest.get(key)?.id !== event.id) continue;
      if (current.some(item => item.id === event.id)) continue;
      added.add(event.id);
      fresh.push({ ...event, state: 'queued' });
    }
    // Keep the highest threshold per category when a batch crosses many tiers.
    const next = [...current, ...fresh].sort((a, b) => b.earnedAt - a.earnedAt).reduce<StoredAchievement[]>((out, item) => {
      const duplicateCategory = item.state === 'queued' && out.some(existing => existing.account === item.account && existing.scope === item.scope && existing.category === item.category && existing.state === 'queued');
      if (!duplicateCategory) out.push(item);
      else {
        const existing = out.find(existing => existing.account === item.account && existing.scope === item.scope && existing.category === item.category && existing.state === 'queued')!;
        if (item.threshold > existing.threshold) { existing.threshold = item.threshold; existing.id = item.id; }
      }
      return out;
    }, []).sort((a, b) => a.earnedAt - b.earnedAt).slice(0, MAX_QUEUE);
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
