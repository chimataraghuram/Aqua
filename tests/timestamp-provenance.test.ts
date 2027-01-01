import { describe, expect, it } from 'vitest';
import { markLiveAcceptance } from '../src/content/observe-submission';
import { shouldReplaceExistingSolution } from '../src/backend/versioning';

describe('timestamp provenance', () => {
  it('promotes a directly observed accepted verdict to live-observed time', () => {
    const result = markLiveAcceptance({
      title: 'Two Sum', slug: 'two-sum', url: 'https://leetcode.com/problems/two-sum',
      language: 'Python', code: 'print(2)', timestamp: 100, timestampKind: 'capture-estimate', capturedAt: 100,
    }, 200);
    expect(result).toMatchObject({ timestamp: 200, timestampKind: 'live-observed', capturedAt: 100 });
  });

  it('does not use a live observation as authoritative replacement ordering', () => {
    expect(shouldReplaceExistingSolution({ identical: false, existingAcceptanceAt: 100, incomingAcceptanceAt: undefined })).toBe(false);
  });
});
