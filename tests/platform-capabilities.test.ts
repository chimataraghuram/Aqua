import { describe, expect, it } from 'vitest';
import { PLATFORM_CAPABILITIES } from '../src/content/platform-capabilities';

describe('platform capability registry', () => {
  it('contains exactly the eight supported adapters without enabling unknown capabilities', () => {
    expect(Object.keys(PLATFORM_CAPABILITIES)).toHaveLength(8);
    expect(PLATFORM_CAPABILITIES.codeforces).toMatchObject({ contest: 'restricted', exactSource: 'editor-or-upload' });
    expect(Object.values(PLATFORM_CAPABILITIES).every(item => item.sql !== 'supported')).toBe(true);
    expect(Object.values(PLATFORM_CAPABILITIES).every(item => item.practice === 'supported')).toBe(true);
  });
});
