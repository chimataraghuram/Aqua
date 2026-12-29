import type { Platform } from './types';

export const AQUA_REGISTRY_VERSION = '1.0.0';

export interface CanonicalProblem {
  canonicalId: string;
  name: string;
  topic: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  platforms: Partial<Record<Platform, { id: string; slug: string; url: string }>>;
  source: string;
  provenance: string;
}

const leetcode = (canonicalId: string, name: string, topic: string, id: string, slug: string, difficulty: CanonicalProblem['difficulty']): CanonicalProblem => ({
  canonicalId, name, topic, difficulty,
  platforms: { leetcode: { id, slug, url: `https://leetcode.com/problems/${slug}/` } },
  source: `https://leetcode.com/problems/${slug}/`,
  provenance: 'Aqua DSA Foundations v1.0.0: independently selected stable LeetCode reference',
});

const neetcode = (problem: CanonicalProblem, slug: string): CanonicalProblem => ({
  ...problem,
  platforms: {
    ...problem.platforms,
    neetcode: { id: slug, slug, url: `https://neetcode.io/problems/${slug}` },
  },
});

/**
 * Original Aqua selection of stable problem references. It contains metadata
 * and links only; no statements, hints, editorials or solutions are bundled.
 */
export const AQUA_DSA_FOUNDATIONS: readonly CanonicalProblem[] = [
  // Arrays
  leetcode('aqua-arrays-001', 'Two Sum', 'Arrays', '1', 'two-sum', 'Easy'),
  leetcode('aqua-arrays-002', 'Best Time to Buy and Sell Stock', 'Arrays', '121', 'best-time-to-buy-and-sell-stock', 'Easy'),
  leetcode('aqua-arrays-003', 'Contains Duplicate', 'Arrays', '217', 'contains-duplicate', 'Easy'),
  leetcode('aqua-arrays-004', 'Product of Array Except Self', 'Arrays', '238', 'product-of-array-except-self', 'Medium'),
  leetcode('aqua-arrays-005', 'Maximum Subarray', 'Arrays', '53', 'maximum-subarray', 'Medium'),
  // Strings
  neetcode(leetcode('aqua-strings-001', 'Valid Anagram', 'Strings', '242', 'valid-anagram', 'Easy'), 'is-anagram'),
  leetcode('aqua-strings-002', 'Valid Palindrome', 'Strings', '125', 'valid-palindrome', 'Easy'),
  leetcode('aqua-strings-003', 'Longest Substring Without Repeating Characters', 'Strings', '3', 'longest-substring-without-repeating-characters', 'Medium'),
  leetcode('aqua-strings-004', 'Longest Palindromic Substring', 'Strings', '5', 'longest-palindromic-substring', 'Medium'),
  leetcode('aqua-strings-005', 'Group Anagrams', 'Strings', '49', 'group-anagrams', 'Medium'),
  // Hashing
  leetcode('aqua-hashing-001', 'Happy Number', 'Hashing', '202', 'happy-number', 'Easy'),
  leetcode('aqua-hashing-002', 'Word Pattern', 'Hashing', '290', 'word-pattern', 'Easy'),
  leetcode('aqua-hashing-003', 'Longest Consecutive Sequence', 'Hashing', '128', 'longest-consecutive-sequence', 'Medium'),
  leetcode('aqua-hashing-004', 'Subarray Sum Equals K', 'Hashing', '560', 'subarray-sum-equals-k', 'Medium'),
  leetcode('aqua-hashing-005', 'First Missing Positive', 'Hashing', '41', 'first-missing-positive', 'Hard'),
  // Searching and sorting
  leetcode('aqua-search-sort-001', 'Binary Search', 'Searching and sorting', '704', 'binary-search', 'Easy'),
  leetcode('aqua-search-sort-002', 'Search in Rotated Sorted Array', 'Searching and sorting', '33', 'search-in-rotated-sorted-array', 'Medium'),
  leetcode('aqua-search-sort-003', 'Find Minimum in Rotated Sorted Array', 'Searching and sorting', '153', 'find-minimum-in-rotated-sorted-array', 'Medium'),
  leetcode('aqua-search-sort-004', 'Merge Intervals', 'Searching and sorting', '56', 'merge-intervals', 'Medium'),
  leetcode('aqua-search-sort-005', 'Sort Colors', 'Searching and sorting', '75', 'sort-colors', 'Medium'),
  // Two pointers
  leetcode('aqua-two-pointers-001', '3Sum', 'Two pointers', '15', '3sum', 'Medium'),
  leetcode('aqua-two-pointers-002', 'Container With Most Water', 'Two pointers', '11', 'container-with-most-water', 'Medium'),
  leetcode('aqua-two-pointers-003', 'Trapping Rain Water', 'Two pointers', '42', 'trapping-rain-water', 'Hard'),
  leetcode('aqua-two-pointers-004', 'Move Zeroes', 'Two pointers', '283', 'move-zeroes', 'Easy'),
  leetcode('aqua-two-pointers-005', 'Squares of a Sorted Array', 'Two pointers', '977', 'squares-of-a-sorted-array', 'Easy'),
  // Stack and queue
  leetcode('aqua-stack-queue-001', 'Valid Parentheses', 'Stack and queue', '20', 'valid-parentheses', 'Easy'),
  leetcode('aqua-stack-queue-002', 'Min Stack', 'Stack and queue', '155', 'min-stack', 'Medium'),
  leetcode('aqua-stack-queue-003', 'Daily Temperatures', 'Stack and queue', '739', 'daily-temperatures', 'Medium'),
  leetcode('aqua-stack-queue-004', 'Evaluate Reverse Polish Notation', 'Stack and queue', '150', 'evaluate-reverse-polish-notation', 'Medium'),
  leetcode('aqua-stack-queue-005', 'Implement Queue using Stacks', 'Stack and queue', '232', 'implement-queue-using-stacks', 'Easy'),
  // Linked lists
  leetcode('aqua-linked-lists-001', 'Reverse Linked List', 'Linked lists', '206', 'reverse-linked-list', 'Easy'),
  leetcode('aqua-linked-lists-002', 'Merge Two Sorted Lists', 'Linked lists', '21', 'merge-two-sorted-lists', 'Easy'),
  leetcode('aqua-linked-lists-003', 'Linked List Cycle', 'Linked lists', '141', 'linked-list-cycle', 'Easy'),
  leetcode('aqua-linked-lists-004', 'Reorder List', 'Linked lists', '143', 'reorder-list', 'Medium'),
  leetcode('aqua-linked-lists-005', 'Remove Nth Node From End of List', 'Linked lists', '19', 'remove-nth-node-from-end-of-list', 'Medium'),
  // Trees
  leetcode('aqua-trees-001', 'Maximum Depth of Binary Tree', 'Trees', '104', 'maximum-depth-of-binary-tree', 'Easy'),
  neetcode(leetcode('aqua-trees-002', 'Invert Binary Tree', 'Trees', '226', 'invert-binary-tree', 'Easy'), 'invert-a-binary-tree'),
  leetcode('aqua-trees-003', 'Binary Tree Level Order Traversal', 'Trees', '102', 'binary-tree-level-order-traversal', 'Medium'),
  leetcode('aqua-trees-004', 'Validate Binary Search Tree', 'Trees', '98', 'validate-binary-search-tree', 'Medium'),
  leetcode('aqua-trees-005', 'Lowest Common Ancestor of a Binary Tree', 'Trees', '236', 'lowest-common-ancestor-of-a-binary-tree', 'Medium'),
  // Recursion
  leetcode('aqua-recursion-001', 'Fibonacci Number', 'Recursion', '509', 'fibonacci-number', 'Easy'),
  leetcode('aqua-recursion-002', 'Pow(x, n)', 'Recursion', '50', 'powx-n', 'Medium'),
  leetcode('aqua-recursion-003', 'Subsets', 'Recursion', '78', 'subsets', 'Medium'),
  leetcode('aqua-recursion-004', 'Permutations', 'Recursion', '46', 'permutations', 'Medium'),
  leetcode('aqua-recursion-005', 'Letter Combinations of a Phone Number', 'Recursion', '17', 'letter-combinations-of-a-phone-number', 'Medium'),
  // Dynamic programming
  neetcode(leetcode('aqua-dp-001', 'Climbing Stairs', 'Dynamic programming', '70', 'climbing-stairs', 'Easy'), 'climbing-stairs'),
  leetcode('aqua-dp-002', 'House Robber', 'Dynamic programming', '198', 'house-robber', 'Medium'),
  leetcode('aqua-dp-003', 'Coin Change', 'Dynamic programming', '322', 'coin-change', 'Medium'),
  leetcode('aqua-dp-004', 'Longest Increasing Subsequence', 'Dynamic programming', '300', 'longest-increasing-subsequence', 'Medium'),
  leetcode('aqua-dp-005', 'Unique Paths', 'Dynamic programming', '62', 'unique-paths', 'Medium'),
];

export function roadmapMembers(problems: readonly CanonicalProblem[] = AQUA_DSA_FOUNDATIONS): readonly string[] {
  // Roadmap completion is canonical-problem based. Additional platform
  // references enrich recognition but must not create extra roadmap slots.
  return problems
    .map(problem => problem.platforms.leetcode ? `leetcode:${problem.platforms.leetcode.slug}` : '')
    .filter(Boolean);
}

export function validateProblemRegistry(problems: readonly CanonicalProblem[] = AQUA_DSA_FOUNDATIONS): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const supportedPlatforms = new Set<Platform>(['leetcode', 'geeksforgeeks', 'codechef', 'hackerrank', 'codeforces', 'code360', 'takeuforward', 'neetcode']);
  const references = new Set<string>();
  for (const problem of problems) {
    if (!problem.canonicalId.trim() || ids.has(problem.canonicalId)) errors.push(`duplicate or missing canonical id: ${problem.canonicalId}`);
    ids.add(problem.canonicalId);
    if (!problem.provenance.trim()) errors.push(`${problem.canonicalId}: missing provenance`);
    if (!/^https:\/\//.test(problem.source)) errors.push(`${problem.canonicalId}: invalid source URL`);
    for (const [platform, reference] of Object.entries(problem.platforms)) {
      if (!supportedPlatforms.has(platform as Platform)) errors.push(`${problem.canonicalId}: unsupported platform ${platform}`);
      if (!reference.id.trim() || !reference.slug.trim() || !/^https:\/\//.test(reference.url)) errors.push(`${problem.canonicalId}: invalid ${platform} reference`);
      const referenceKey = `${platform}:${reference.slug.trim().toLowerCase()}`;
      if (references.has(referenceKey)) errors.push(`${problem.canonicalId}: duplicate platform reference ${referenceKey}`);
      references.add(referenceKey);
    }
  }
  return errors;
}
