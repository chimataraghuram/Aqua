import type { Platform } from '../../shared/types';

const mark = {
  leetcode: { text: 'LC', color: '#9a4d05' },
  geeksforgeeks: { text: 'GFG', color: '#157541' },
  codechef: { text: 'CC', color: '#854018' },
  hackerrank: { text: 'HR', color: '#75e0ac' },
};

export default function PlatformMark({ platform }: { platform: Platform }) {
  const { text, color } = mark[platform];
  return <span aria-hidden="true" style={{ color, fontSize: 10, lineHeight: 1, fontWeight: 800 }}>{text}</span>;
}
