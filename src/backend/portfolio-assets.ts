import { ACHIEVEMENTS, achievementDefinition, type StoredAchievement } from '../shared/achievements';
import { README_PLATFORM_REGISTRY } from '../shared/readme-theme';

export interface RepositoryBinaryAsset {
  path: string;
  contentBase64: string;
}

const achievementArtwork = import.meta.glob('../assets/achievements/*-front.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const platformArtwork: Record<string, string> = {
  leetcode: 'leetcode.png',
  geeksforgeeks: 'gfg.png',
  codechef: 'codechef.png',
  hackerrank: 'hackerrank.png',
  codeforces: 'codeforces.svg',
  neetcode: 'neetcode.png',
  takeuforward: 'takeuforward.png',
  code360: 'code360.png',
};

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let start = 0; start < bytes.length; start += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(start, start + chunkSize));
  }
  return btoa(binary);
}

async function readAsset(path: string, source: string): Promise<RepositoryBinaryAsset> {
  const url = /^(?:data:|chrome-extension:|moz-extension:)/.test(source)
    ? source
    : chrome.runtime.getURL(source.replace(/^\/+/, ''));
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Aqua could not load portfolio artwork: ${path}`);
  return { path, contentBase64: toBase64(new Uint8Array(await response.arrayBuffer())) };
}

/**
 * Loads only the logo set and already-earned badge fronts needed by this
 * repository. Locked badge artwork never leaves the extension package.
 */
export async function repositoryPortfolioAssets(earned: readonly Pick<StoredAchievement, 'category' | 'threshold'>[]): Promise<RepositoryBinaryAsset[]> {
  const platformFiles = README_PLATFORM_REGISTRY.map(async platform => {
    const fileName = platformArtwork[platform.id];
    if (!fileName) throw new Error(`Missing portfolio logo mapping for ${platform.id}.`);
    return readAsset(`.aqua/assets/platforms/${platform.id}${fileName.endsWith('.svg') ? '.svg' : '.png'}`, `images/platforms/${fileName}`);
  });

  const earnedNames = new Set(earned.flatMap(record => {
    const definition = achievementDefinition(record.category, record.threshold);
    return definition ? [definition.image] : [];
  }));
  const earnedFiles = [...earnedNames].map(async image => {
    const source = achievementArtwork[`../assets/achievements/${image}-front.png`];
    if (!source) throw new Error(`Missing earned achievement artwork: ${image}`);
    return readAsset(`.aqua/assets/achievements/${image}-front.png`, source);
  });
  return Promise.all([...platformFiles, ...earnedFiles]);
}

export function expectedAchievementArtworkCount(): number {
  return ACHIEVEMENTS.length;
}
