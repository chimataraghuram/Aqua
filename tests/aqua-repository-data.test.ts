import { describe, expect, it } from 'vitest';
import {
  AQUA_REPOSITORY_FORMAT_VERSION,
  AQUA_REPOSITORY_MANIFEST_PATH,
  AQUA_REPOSITORY_SCHEMA_VERSION,
  aquaRepositoryManifest,
  isAquaRepositoryManifest,
  serializeAquaRepositoryManifest,
} from '../src/shared/aqua-repository-data';

const destination = { login: 'ChimaTaraghuram', repository: 'Practice', branch: 'feature/v2' };

describe('Aqua repository manifest', () => {
  it('describes the destination-scoped managed data without source code or credentials', () => {
    const manifest = aquaRepositoryManifest(destination);
    expect(manifest.schemaVersion).toBe(AQUA_REPOSITORY_SCHEMA_VERSION);
    expect(manifest.formatVersion).toBe(AQUA_REPOSITORY_FORMAT_VERSION);
    expect(manifest.destination).toEqual({ login: 'chimataraghuram', repository: 'practice', branch: 'feature/v2' });
    expect(manifest.authoritativeProgressPath).toBe('.aqua/progress/chimataraghuram/feature%2Fv2.json');
    expect(manifest.migration.unsupportedSchemaPolicy).toBe('preserve-and-do-not-overwrite');
    expect(manifest.managedPaths).toContain(AQUA_REPOSITORY_MANIFEST_PATH);
    expect(manifest.recordSchema.sourceStorage).toBe('solution-files-only');
    expect(JSON.stringify(manifest)).not.toMatch(/token|cookie|authorization|sourceCode/i);
  });

  it('serializes deterministically and validates only the matching destination', () => {
    const serialized = serializeAquaRepositoryManifest(destination);
    expect(serialized.endsWith('\n')).toBe(true);
    const parsed = JSON.parse(serialized);
    expect(isAquaRepositoryManifest(parsed, destination)).toBe(true);
    expect(isAquaRepositoryManifest(parsed, { ...destination, branch: 'main' })).toBe(false);
    expect(serializeAquaRepositoryManifest(destination)).toBe(serialized);
  });

  it('rejects malformed or unsupported manifests so user-managed files are preserved', () => {
    const manifest = aquaRepositoryManifest(destination);
    expect(isAquaRepositoryManifest({ ...manifest, schemaVersion: 99 })).toBe(false);
    expect(isAquaRepositoryManifest({ ...manifest, managedPaths: ['.aqua/manifest.json', 7] })).toBe(false);
    expect(isAquaRepositoryManifest({ ...manifest, recordSchema: undefined })).toBe(false);
    expect(isAquaRepositoryManifest({ ...manifest, migration: { minimumReaderSchema: 99, unsupportedSchemaPolicy: 'preserve-and-do-not-overwrite' } })).toBe(false);
    expect(isAquaRepositoryManifest(null)).toBe(false);
  });
});
