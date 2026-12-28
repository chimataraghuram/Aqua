import { languageIdentity } from '../shared/readme-theme';

/** Allocate only a new SQL path; never rename or overwrite an occupied path. */
export function dialectSpecificPath(basePath: string, language: string, occupied: ReadonlySet<string>): string {
  if (!basePath.toLowerCase().endsWith('.sql')) return basePath;
  const stem = basePath.slice(0, -4);
  const identity = languageIdentity(language);
  const suffix = (identity.toLowerCase().startsWith('sql:') ? identity.slice(4) : 'sql')
    .replace(/[^a-z0-9-]+/gi, '-').replace(/^-+|-+$/g, '') || 'sql';
  let candidate = `${stem}-${suffix}.sql`;
  let index = 2;
  while (occupied.has(candidate)) candidate = `${stem}-${suffix}-${index++}.sql`;
  return candidate;
}
