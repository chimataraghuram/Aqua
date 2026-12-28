import type { Platform } from '../shared/types';

export interface PlatformCapability {
  platform: Platform;
  routeHosts: readonly string[];
  acceptedVerdict: 'dom-marker' | 'status-page' | 'unknown';
  exactSource: 'editor-or-upload' | 'editor' | 'unknown';
  sql: 'supported' | 'unsupported' | 'unknown';
  timestamp: 'verified-when-status-exposes-it' | 'live-observed';
  practice: 'supported' | 'unknown';
  contest: 'restricted' | 'unknown';
}

/** Declarative facts used for maintenance and tests; adapters remain authoritative. */
export const PLATFORM_CAPABILITIES: Readonly<Record<Platform, PlatformCapability>> = {
  leetcode: { platform: 'leetcode', routeHosts: ['leetcode.com'], acceptedVerdict: 'dom-marker', exactSource: 'editor', sql: 'unknown', timestamp: 'live-observed', practice: 'supported', contest: 'unknown' },
  geeksforgeeks: { platform: 'geeksforgeeks', routeHosts: ['geeksforgeeks.org'], acceptedVerdict: 'dom-marker', exactSource: 'editor', sql: 'unknown', timestamp: 'live-observed', practice: 'supported', contest: 'unknown' },
  codechef: { platform: 'codechef', routeHosts: ['codechef.com'], acceptedVerdict: 'dom-marker', exactSource: 'editor', sql: 'unknown', timestamp: 'live-observed', practice: 'supported', contest: 'unknown' },
  hackerrank: { platform: 'hackerrank', routeHosts: ['hackerrank.com'], acceptedVerdict: 'dom-marker', exactSource: 'editor', sql: 'unknown', timestamp: 'live-observed', practice: 'supported', contest: 'unknown' },
  codeforces: { platform: 'codeforces', routeHosts: ['codeforces.com'], acceptedVerdict: 'status-page', exactSource: 'editor-or-upload', sql: 'unknown', timestamp: 'verified-when-status-exposes-it', practice: 'supported', contest: 'restricted' },
  neetcode: { platform: 'neetcode', routeHosts: ['neetcode.io'], acceptedVerdict: 'dom-marker', exactSource: 'editor', sql: 'unknown', timestamp: 'live-observed', practice: 'supported', contest: 'unknown' },
  takeuforward: { platform: 'takeuforward', routeHosts: ['takeuforward.org'], acceptedVerdict: 'dom-marker', exactSource: 'editor', sql: 'unknown', timestamp: 'live-observed', practice: 'supported', contest: 'unknown' },
  code360: { platform: 'code360', routeHosts: ['naukri.com', 'code360.com'], acceptedVerdict: 'dom-marker', exactSource: 'editor', sql: 'unknown', timestamp: 'live-observed', practice: 'supported', contest: 'unknown' },
};
