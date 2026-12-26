import type { Platform } from '../../shared/types';

const icon: Record<Platform, string> = {
  leetcode: 'leetcode.png',
  geeksforgeeks: 'gfg.png',
  codechef: 'codechef.png',
  hackerrank: 'hackerrank.png',
  codeforces: 'codeforces.png',
  code360: 'code360.png',
  takeuforward: 'takeuforward.png',
  neetcode: 'neetcode.png',
};

export default function PlatformMark({ platform, size = 18 }: { platform: Platform; size?: number }) {
  return <img src={`/images/platforms/${icon[platform]}`} alt="" width={size} height={size} style={{ objectFit: 'contain' }} />;
}
