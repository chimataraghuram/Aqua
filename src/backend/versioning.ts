/** Conservative source-version decision. A content difference is never proof
 * of recency; replacement requires a strictly newer authoritative acceptance
 * timestamp. */
export function shouldReplaceExistingSolution(input: {
  identical: boolean;
  existingAcceptanceAt?: number;
  incomingAcceptanceAt?: number;
}): boolean {
  if (input.identical) return false;
  const existing = input.existingAcceptanceAt;
  const incoming = input.incomingAcceptanceAt;
  if (typeof existing !== 'number' || typeof incoming !== 'number' || !Number.isFinite(existing) || !Number.isFinite(incoming)) return false;
  return incoming > existing;
}
