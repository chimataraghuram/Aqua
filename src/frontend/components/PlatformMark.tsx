import type { Platform } from '../../shared/types';

const icon: Record<Platform, string> = {
  leetcode: 'leetcode.png',
  geeksforgeeks: 'gfg.png',
  codechef: 'codechef.png',
  hackerrank: 'hackerrank.png',
  codeforces: 'codeforces.svg',
  code360: 'code360.svg',
  takeuforward: 'takeuforward.svg',
  neetcode: 'neetcode.svg',
};

export default function PlatformMark({ platform, size = 18 }: { platform: Platform; size?: number }) {
  return <img src={`/images/platforms/${icon[platform]}`} alt="" width={size} height={size} style={{ objectFit: 'contain' }} />;
}
