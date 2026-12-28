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
});
