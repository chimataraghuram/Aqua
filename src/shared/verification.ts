import type { GitHubConnectionState } from './types';

/** Device verification always owns the page while it is pending. */
export const isDedicatedVerificationState = (connection?: GitHubConnectionState) =>
  connection?.status === 'pending';
