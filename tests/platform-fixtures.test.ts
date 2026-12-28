import { describe, expect, it } from 'vitest';
import { acceptedFixture, malformedResponseFixture, pendingFixture, rejectedFixture } from './fixtures/platform';

describe('shared synthetic platform fixtures', () => {
  it('creates stable accepted, rejected, pending and malformed cases without live requests', () => {
    expect(acceptedFixture('codeforces')).toMatchObject({ platform: 'codeforces', timestampKind: 'live-observed' });
    expect(rejectedFixture('code360').verdict).toBe('rejected');
    expect(pendingFixture('neetcode').verdict).toBe('pending');
    expect(malformedResponseFixture()).toEqual({ status: 200, payload: { submission: null } });
  });
});
