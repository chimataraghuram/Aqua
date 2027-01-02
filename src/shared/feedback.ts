export const FEEDBACK_ENDPOINTS: Record<FeedbackSource, string> = {
  dashboard:
    'https://script.google.com/macros/s/AKfycbyhj-ZC_wQ9YxdvxFq-HwJVHmvyhwZ7Wn_9KYs9bS1yQHOgSq9RFsVlrZeLDu4DXLg/exec',
  uninstall:
    'https://script.google.com/macros/s/AKfycbwuTbjN_tpF2s3W2pq9rSYkLLhmcaIkK8RRXs75ohpadlBm_06lgu0w81tihIpDp1A/exec',
};

export const FEEDBACK_MAX_LENGTH = 2000;
export const FEEDBACK_TIMEOUT_MS = 15000;

export type FeedbackSource = 'dashboard' | 'uninstall';

export interface FeedbackSubmissionPayload {
  source: FeedbackSource;
  reason: string;
  feedback: string;
  website: string;
}

export type FeedbackSubmissionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

export async function submitFeedback(
  payload: FeedbackSubmissionPayload,
): Promise<FeedbackSubmissionResult> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), FEEDBACK_TIMEOUT_MS);

  try {
    const response = await fetch(FEEDBACK_ENDPOINTS[payload.source], {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=UTF-8',
      },
      body: JSON.stringify({
        source: payload.source,
        reason: payload.reason,
        feedback: payload.feedback.trim().slice(0, FEEDBACK_MAX_LENGTH),
        website: payload.website,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return { ok: false, message: "Couldn't send your feedback. Please try again." };
    }

    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (
      data &&
      typeof data === 'object' &&
      'success' in data &&
      (data as { success?: unknown }).success === true
    ) {
      return { ok: true, message: 'Thank you for your feedback!' };
    }

    return { ok: false, message: "Couldn't send your feedback. Please try again." };
  } catch {
    return { ok: false, message: "Couldn't send your feedback. Please try again." };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
