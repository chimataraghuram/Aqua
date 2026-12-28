import fs from 'node:fs';
import { env, exit } from 'node:process';

const README = 'README.md';
const REGISTRY = '.github/contributors.json';
const START = '<!-- AQUA-CONTRIBUTORS:START -->';
const END = '<!-- AQUA-CONTRIBUTORS:END -->';
const loginPattern = /^[a-z0-9](?:[a-z0-9-]{0,37})$/i;

const registry = JSON.parse(fs.readFileSync(REGISTRY, 'utf8'));
if (env.AQUA_BASE_BRANCH && env.AQUA_BASE_BRANCH !== registry.approvedBranch) {
  console.log(`approved branch mismatch: ${env.AQUA_BASE_BRANCH}`);
  exit(0);
}
const maxPerRow = Number.isInteger(registry.maxPerRow) && registry.maxPerRow > 0 ? registry.maxPerRow : 5;
const contributors = Array.isArray(registry.contributors) ? registry.contributors : [];

function validContributor(item) {
  return item && typeof item.login === 'string' && loginPattern.test(item.login) &&
    typeof item.role === 'string' && item.role.length <= 80 &&
    typeof item.firstAcceptedAt === 'string' && Number.isFinite(Date.parse(item.firstAcceptedAt)) &&
    typeof item.avatar === 'string' && item.avatar.length > 0;
}

function candidateFromArgs() {
  const raw = env.AQUA_MERGED_PR;
  if (!raw) return undefined;
  const value = JSON.parse(raw);
  const login = value?.user?.login;
  const type = value?.user?.type;
  if (typeof login !== 'string' || type === 'Bot' || /\[bot\]$/i.test(login)) return undefined;
  const mergedAt = value?.merged_at || value?.closed_at;
  if (!value?.merged || !mergedAt || !Number.isFinite(Date.parse(mergedAt))) return undefined;
  return {
    login,
    role: 'Contributor',
    firstAcceptedAt: new Date(mergedAt).toISOString(),
    avatar: `https://github.com/${encodeURIComponent(login)}.png?size=160`,
  };
}

for (const item of contributors) {
  if (!validContributor(item)) throw new Error(`Invalid contributor metadata for ${item?.login ?? 'unknown'}`);
}
for (const required of ['chimataraghuram', 'techboy02a']) {
  const item = contributors.find(entry => entry.login.toLowerCase() === required);
  if (!item?.pinned) throw new Error(`${required} must remain pinned in the first contributor positions`);
}

const candidate = candidateFromArgs();
if (candidate && !contributors.some(item => item.login.toLowerCase() === candidate.login.toLowerCase())) contributors.push(candidate);
const seen = new Set();
const deduped = contributors.filter(item => {
  const key = item.login.toLowerCase();
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});
const pinned = deduped.filter(item => item.pinned).sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
const owner = pinned.find(item => item.login.toLowerCase() === 'chimataraghuram');
const techboy = pinned.find(item => item.login.toLowerCase() === 'techboy02a');
const rest = deduped.filter(item => item !== owner && item !== techboy)
  .sort((a, b) => Date.parse(a.firstAcceptedAt) - Date.parse(b.firstAcceptedAt) || a.login.localeCompare(b.login));
const ordered = [owner, techboy, ...rest].filter(Boolean);
if (env.AQUA_DRY_RUN === '1') {
  console.log(JSON.stringify({ contributors: ordered.map(item => item.login), candidate: candidate?.login ?? null }));
  exit(0);
}

const rows = [];
for (let index = 0; index < ordered.length; index += maxPerRow) {
  const row = ordered.slice(index, index + maxPerRow);
  rows.push(`  ${row.map(item => `<a href="https://github.com/${item.login}"><img src="${item.avatar}" width="80" height="80" alt="${item.login}" /></a>`).join('&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;')}<br />`);
  rows.push(`  ${row.map(item => `<a href="https://github.com/${item.login}"><sub><strong>${item.label || `@${item.login}`}</strong></sub></a>`).join('&nbsp;&nbsp;&nbsp;&nbsp;')}<br />`);
  rows.push(`  ${row.map(item => `<sub><code>${item.role}</code></sub>`).join('&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;')}`);
}
const block = `${START}\n<p align="center">\n${rows.join('\n')}\n</p>\n${END}`;
const readme = fs.readFileSync(README, 'utf8');
const marker = new RegExp(`${START}[\\s\\S]*?${END}`);
if (!marker.test(readme)) throw new Error('Contributor markers not found');
const nextReadme = readme.replace(marker, block);
if (nextReadme !== readme) fs.writeFileSync(README, nextReadme);
fs.writeFileSync(REGISTRY, `${JSON.stringify({ ...registry, contributors: ordered }, null, 2)}\n`);
console.log(`contributors=${ordered.length} changed=${nextReadme !== readme}`);
