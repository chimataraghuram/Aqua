import type { SyncDestination } from './types';

export const AQUA_REPOSITORY_MANIFEST_PATH = '.aqua/manifest.json';
export const AQUA_REPOSITORY_SCHEMA_VERSION = 1;
export const AQUA_REPOSITORY_FORMAT_VERSION = '2.0.0';

export interface AquaRepositoryManifest {
  schemaVersion: number;
  formatVersion: string;
  destination: SyncDestination;
  authoritativeProgressPath: string;
  migration: {
    minimumReaderSchema: number;
    unsupportedSchemaPolicy: 'preserve-and-do-not-overwrite';
  };
  managedPaths: readonly string[];
  recordSchema: {
    acceptedSubmission: string;
    timestampProvenance: readonly string[];
    sourceStorage: 'solution-files-only';
  };
}

export function aquaRepositoryManifest(destination: SyncDestination): AquaRepositoryManifest {
  return {
    schemaVersion: AQUA_REPOSITORY_SCHEMA_VERSION,
    formatVersion: AQUA_REPOSITORY_FORMAT_VERSION,
    destination: {
      login: destination.login.toLowerCase(),
      repository: destination.repository.toLowerCase(),
      branch: destination.branch,
    },
    authoritativeProgressPath: `.aqua/progress/${destination.login.toLowerCase()}/${encodeURIComponent(destination.branch)}.json`,
    migration: {
      minimumReaderSchema: AQUA_REPOSITORY_SCHEMA_VERSION,
      unsupportedSchemaPolicy: 'preserve-and-do-not-overwrite',
    },
    managedPaths: [
      AQUA_REPOSITORY_MANIFEST_PATH,
      `.aqua/progress/${destination.login.toLowerCase()}/${encodeURIComponent(destination.branch)}.json`,
      '.aqua/portfolio-metadata.json',
      '.aqua/catalog/',
      '.aqua/coding-activity.svg',
    ],
    recordSchema: {
      acceptedSubmission: 'verified accepted submission metadata; source remains in the solution file',
      timestampProvenance: ['verified-acceptance', 'live-observed', 'capture-estimate', 'unavailable'],
      sourceStorage: 'solution-files-only',
    },
  };
}

export function serializeAquaRepositoryManifest(destination: SyncDestination): string {
  return `${JSON.stringify(aquaRepositoryManifest(destination), null, 2)}\n`;
}

export function isAquaRepositoryManifest(value: unknown, destination?: SyncDestination): value is AquaRepositoryManifest {
  const manifest = value as Partial<AquaRepositoryManifest> | null;
  if (!manifest || manifest.schemaVersion !== AQUA_REPOSITORY_SCHEMA_VERSION || manifest.formatVersion !== AQUA_REPOSITORY_FORMAT_VERSION) return false;
  if (!manifest.destination || typeof manifest.destination.login !== 'string' || typeof manifest.destination.repository !== 'string' || typeof manifest.destination.branch !== 'string') return false;
  if (destination && (manifest.destination.login !== destination.login.toLowerCase() || manifest.destination.repository !== destination.repository.toLowerCase() || manifest.destination.branch !== destination.branch)) return false;
  return typeof manifest.authoritativeProgressPath === 'string' &&
    manifest.migration?.minimumReaderSchema === AQUA_REPOSITORY_SCHEMA_VERSION &&
    manifest.migration.unsupportedSchemaPolicy === 'preserve-and-do-not-overwrite' &&
    Array.isArray(manifest.managedPaths) && manifest.managedPaths.every(path => typeof path === 'string') &&
    Boolean(manifest.recordSchema);
}

/** Metadata is derived from authoritative progress entries; source code is never copied into `.aqua`. */
export function repositoryRecordSummary(entries: readonly { platform: string; path: string }[]) {
  return {
    recordCount: entries.length,
    platforms: [...new Set(entries.map(entry => entry.platform))].sort(),
    paths: entries.map(entry => entry.path).sort(),
  } as const;
}
