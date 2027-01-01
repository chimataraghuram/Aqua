import { describe, expect, it } from 'vitest';
import { buildAquaShareUrl, createAquaShareSnapshot, decodeAquaShareSnapshot, encodeAquaShareSnapshot } from '../src/shared/share-snapshot';

describe('Aqua share snapshots', () => {
  it('round-trips compact immutable data', () => {
    const snapshot = createAquaShareSnapshot({ login: 'chimataraghuram', solved: 166, currentStreak: 9, longestStreak: 12, milestone: 250, date: '2026-12-28' });
    expect(decodeAquaShareSnapshot(encodeAquaShareSnapshot(snapshot))).toEqual(snapshot);
    expect(buildAquaShareUrl({ login: snapshot.u, solved: snapshot.p, currentStreak: snapshot.s, longestStreak: snapshot.b, milestone: snapshot.g.n, date: snapshot.d })).toContain('#');
  });
  it('rejects malformed, oversized and unsafe payloads', () => {
    expect(decodeAquaShareSnapshot('')).toBeNull();
    expect(decodeAquaShareSnapshot('!'.repeat(30))).toBeNull();
    expect(() => createAquaShareSnapshot({ login: 'bad name', solved: 1, currentStreak: 0, longestStreak: 0 })).toThrow();
  });
  it('keeps personalised QR destinations distinct by GitHub user', () => {
    const first = buildAquaShareUrl({ login: 'aqua-one', solved: 10, currentStreak: 2, longestStreak: 4, date: '2026-12-28' });
    const second = buildAquaShareUrl({ login: 'aqua-two', solved: 10, currentStreak: 2, longestStreak: 4, date: '2026-12-28' });
    expect(first).not.toBe(second);
    expect(decodeAquaShareSnapshot(first.split('#')[1])).toMatchObject({ u: 'aqua-one', p: 10 });
    expect(decodeAquaShareSnapshot(second.split('#')[1])).toMatchObject({ u: 'aqua-two', p: 10 });
  });
});
