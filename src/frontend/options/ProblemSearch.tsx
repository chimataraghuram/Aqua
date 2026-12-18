import { useEffect, useState } from 'react';
import type { SyncRecord } from '../../shared/types';
import { languageLabel, platformLabel } from '../../shared/utils';

const normalize = (value: string) => value.toLowerCase().replace(/[-_]+/g, ' ').trim();

export function searchProblems(records: SyncRecord[], query: string) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const seen = new Set<string>();
  return records.filter(({ submission, status, path }) => {
    if (status !== 'success') return false;
    const key = (submission.platform || 'leetcode') + ':' + normalize(submission.slug);
    if (seen.has(key)) return false;
    const fields = normalize([
      submission.title, submission.slug, submission.id, platformLabel(submission.platform),
      submission.difficulty, submission.language, languageLabel(submission.language, path), ...(submission.tags ?? []),
    ].filter(Boolean).join(' '));
    if (!words.every(word => fields.includes(word))) return false;
    seen.add(key);
    return true;
  });
}

export default function ProblemSearch({ load }: { load: () => Promise<{ progress?: SyncRecord[]; error?: string }> }) {
  const [query, setQuery] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [records, setRecords] = useState<SyncRecord[]>();
  const [error, setError] = useState('');
  useEffect(() => {
    if (!enabled || records || error) return;
    let active = true;
    void load().then(result => {
      if (!active) return;
      if (Array.isArray(result.progress)) setRecords(result.progress);
      else setError(result.error || 'Could not load synced problems.');
    }).catch(() => { if (active) setError('Could not load synced problems.'); });
    return () => { active = false; };
  }, [enabled, records, error, load]);

  const results = records && searchProblems(records, query);
  return (
    <section className="card aqua-problem-search" aria-labelledby="problem-search-title">
      <h2 id="problem-search-title">Smart Problem Search</h2>
      <label htmlFor="aqua-problem-query">Search synced problems by name, platform, difficulty, topic or language.</label>
      <input id="aqua-problem-query" type="search" value={query} placeholder="Try LeetCode easy array Python"
        onFocus={() => setEnabled(true)} onChange={event => { setQuery(event.target.value); setEnabled(true); }} />
      {enabled && !results && !error && <p role="status">Loading synced problems…</p>}
      {error && <p role="status">{error} <button type="button" className="secondary" onClick={() => setError('')}>Retry</button></p>}
      {results && (query.trim() || !results.length) && <>
        <p role="status">{results.length ? results.length + ' matching problems' : 'No matching synced problems.'}
          {results.length > 25 && ' · Showing the first 25. Refine your search for more.'}</p>
        <ul>{results.slice(0, 25).map(({ id, submission, commitUrl, path }) => (
          <li key={id}>
            <a href={commitUrl} target="_blank" rel="noreferrer">{submission.title}</a>
            <span>{[platformLabel(submission.platform), submission.difficulty, languageLabel(submission.language, path), ...(submission.tags ?? [])].filter(Boolean).join(' · ')}</span>
          </li>
        ))}</ul>
      </>}
    </section>
  );
}
