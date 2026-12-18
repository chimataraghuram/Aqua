import { useEffect, useState } from 'react';
import type { GitHubConnectionState } from '../../shared/types';

export default function GitHubVerificationCode({ connection }: { connection?: GitHubConnectionState }) {
  const expiresAt = connection?.status === 'pending' ? connection.expiresAt : undefined;
  const [expired, setExpired] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    setExpired(false);
    setFeedback('');
    if (expiresAt === undefined) return;
    const timer = window.setTimeout(() => setExpired(true), Math.max(0, expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiresAt]);

  if (connection?.status !== 'pending' || expired || Date.now() >= connection.expiresAt) return null;

  return (
    <p className="motion-reveal">
      GitHub code <code style={{ userSelect: 'text' }}>{connection.userCode}</code>{' '}
      <button type="button" onClick={async () => {
        if (Date.now() >= connection.expiresAt) return;
        try {
          await navigator.clipboard.writeText(connection.userCode);
          setFeedback('Copied');
        } catch {
          setFeedback('Select and copy the code manually.');
        }
      }}>Copy code</button>
      {feedback && <>{' '}<span className="motion-reveal motion-reveal-inline" role="status">{feedback}</span></>}
    </p>
  );
}
