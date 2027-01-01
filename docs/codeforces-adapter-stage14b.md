# Codeforces adapter — Aqua v2.0 Stage 14B

This document describes the implementation-readiness adapter. It is not a production-support claim; Stage 14C still requires manual end-to-end verification with a permitted test repository.

## Supported practice routes

- Problem pages: `/problemset/problem/{contestId}/{index}`
- Full regular submission form: `/problemset/submit`
- Personal status table: `/problemset/status?my=on`

Contest, virtual, Gym, group and mashup routes are not matched. Unknown routes fail closed.

## Capture and verdict flow

The content adapter captures only on the native form `submit` event, after the user has initiated submission. It reads the selected `sourceFile` only, or the complete Ace/plain editor value through Aqua's existing page-world editor bridge. It never records keystrokes, credentials, cookies or unrelated files. The captured source is held in extension-local storage as a bounded, expiring `codeforcesPending` record.

The status observer reads only `table.status-frame-datatable tr[data-submission-id]` rows and uses `submissionverdict="OK"` plus `waiting="false"`. Visible text is deliberately ignored because Codeforces can replace “Accepted” with “Happy New Year!”. Missing or contradictory attributes are unverified.

Pending records are associated conservatively by contest/index, normalized language, account when available, timestamp window and a unique candidate. The adapter never chooses the latest row when more than one candidate is plausible. On a unique accepted match, it creates the normal Aqua `Submission` and sends it through the existing durable GitHub sync queue; the Codeforces pending source is deleted only after sync succeeds or is skipped by the existing idempotency checks.

## Permissions and privacy

The only new host is `https://codeforces.com/*`; no new API, cookie, scripting, debugger, webRequest, analytics or remote code capability is added. Codeforces content scripts are route-limited and all messages are sender/frame/URL validated. Source is transmitted only through the user's existing GitHub authorization.

## Known limitations

- Stage 14A did not include a personal submission, so the exact post-submit navigation and source-page association remain unverified.
- Codeforces timestamp and language rendering can change; unknown rows are ignored rather than guessed.
- Ambiguous simultaneous submissions remain pending until a unique status-row match appears or the record expires.
- Stage 14C must verify Ace, plain-text and file-upload flows, restarts, retries, duplicate mutations, wrong answers and all contest exclusions with a dedicated test repository. No live submission is performed by this implementation stage.

## Stage 14C manual checklist

1. Submit a regular practice problem from the sidebar and verify exact source capture.
2. Submit from `/problemset/submit` using Ace and plain-text editors.
3. Submit an explicitly selected source file and verify byte-preserving sync.
4. Verify pending, accepted and non-accepted verdict transitions.
5. Verify the submission ID, language and timestamp association in the GitHub solution metadata.
6. Reload the status page, restart the browser and restart the service worker; ensure no duplicate commit.
7. Repeat a problem in two tabs/languages and confirm ambiguous candidates remain pending.
8. Verify active contest, virtual, Gym, group and mashup routes never capture or sync.
9. Verify disabled Codeforces and missing GitHub/repository configuration fail safely.
10. Run the existing LeetCode, GeeksforGeeks, CodeChef and HackerRank regression suite.
