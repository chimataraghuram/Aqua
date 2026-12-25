# Chrome Web Store review notes

For the current candidate, use the [v1.5.0 release report, acceptance matrix and submission checklist](v1.5.0-release.md). The historical audit/counts below are not fresh v1.5.0 live certification. The public baseline verified during release preparation is v1.4.4.

## Upload

Run `npm ci` and `npm run package:chrome` with Node 22.12+ and PowerShell 7. The script creates a versioned `dist/Aqua-Chrome-<version>.zip` and a separate SHA-256 checksum. Upload only the ZIP. Chrome Web Store handles signing, so do not add SSH credentials, a signing key, or a GitHub token to the package.

- **Single purpose** — Save accepted coding-practice solutions to a GitHub repository the user chooses.
- **Privacy policy** — [Aqua Privacy Policy](https://github.com/chimataraghuram/Aqua/blob/main/PRIVACY.md). Use the live URL after the release branch is merged.
- **Support** — [Aqua GitHub issues](https://github.com/chimataraghuram/Aqua/issues).
- **Distribution** — Free. Choose the intended regions, set the primary category and language, and complete the publisher's contact and verification fields.
- **Privacy disclosure** — Use the dashboard definitions to disclose GitHub account identifiers and authentication information, submitted source code and problem metadata, and the website activity used to detect acceptance. Explain that the committed active-tab address controls Privacy Zone locally. The developer does not receive this data. GitHub receives authentication and sync data. See the [permission justifications](permissions-reference.md) for every grant in the ZIP.
- **Publisher checklist** — Confirm publisher registration and 2-Step Verification, provide current contact details, and choose the listing category, language, visibility, and regions. Complete the Privacy practices and Test instructions tabs before submitting for review. [Publishing guide](https://developer.chrome.com/docs/webstore/publish)
- **Remote code** — Aqua ships its executable code in the ZIP. GitHub responses, the profile image, and links are data or navigation. The packaging check verifies local entry points and fails on remote script tags or dynamic JavaScript evaluation in the compiled ZIP contents. [Chrome Manifest V3 requirements](https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements)

## Store listing disclosure

Show this before install alongside the privacy policy and complete the dashboard declarations using the actual behavior of the final ZIP:

> Aqua connects to GitHub to save accepted coding solutions to the repository and branch you choose. After linking, Aqua reads submitted editor code on supported practice pages and sends accepted code and metadata directly to GitHub. It replaces and maintains the linked branch's root README. Optional About updates are on by default and can be disabled before confirmation. New repositories default to Public; choose Private to restrict access. Aqua displays a verification code on its dedicated page and in a notification. It copies that code only after an explicit user copy action, never reads the clipboard, and needs no dedicated clipboard or offscreen permissions. Aqua has no developer-operated backend, advertising or telemetry.

The listing and onboarding should make these uses clear before the user authorizes GitHub or links a repository. A privacy policy alone does not replace prominent disclosure and informed consent. [Chrome Web Store disclosure requirements](https://developer.chrome.com/docs/webstore/program-policies/disclosure-requirements)

## Dashboard answers

**Single purpose**

> Save accepted coding-practice solutions to a GitHub repository and branch chosen by the user.

**Detailed description** — Use the listing disclosure above. Include LeetCode, GeeksforGeeks, CodeChef, and HackerRank only as supported platforms. On LeetCode and HackerRank, Aqua can also read the source-code field in the user's own submission request. Aqua waits for an accepted verdict before syncing to GitHub.

| Packaged permission | Justification |
| --- | --- |
| `storage` | Stores GitHub sign-in state, the selected destination, preferences, sync history, pending retries, and cached progress in browser extension storage. |
| `alarms` | Resumes GitHub verification polling if the worker suspends and periodically refreshes progress from the linked repository. |
| `notifications` | Shows the GitHub verification code and sync results. |
| `activeTab` | Reads the active tab's committed URL when Aqua opens to select the regular popup or Privacy Zone. |
| Supported coding-site hosts | LeetCode, both GeeksforGeeks hosts, CodeChef, and HackerRank allow the scripts to read submitted code and problem details and observe verdicts on supported routes. |
| `github.com` | Starts GitHub Device Flow and polls GitHub for authorization. |
| `api.github.com` | Loads the profile and repository choices, saves solutions and repository documentation, refreshes progress, and supports pull requests on protected branches. |

**Data categories** — Disclose personally identifiable information for the GitHub username, authentication information for OAuth credentials and device codes, website content for source code and problem details, user activity for submission actions and verdicts, and URL handling under the applicable browsing category. Describe the active-tab URL as local popup routing and the problem URL as sync metadata. Verify the labels against the current dashboard. [Google User Data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq)

> Aqua processes GitHub account identifiers and OAuth credentials for sign-in. It handles submitted source, verdicts, problem links and metadata, and repository information for synchronization. Browser extension storage keeps credentials, preferences, recent sync records, pending retries, and cached progress. Pending retries can include source code and have no automatic expiry. Aqua sends sign-in and sync data directly to GitHub over HTTPS. Public repositories make synced files visible to anyone. The developer does not operate a data backend or receive or sell this data.

**Limited Use** — Certify only against the submitted build and actual publishing practices. Aqua uses and transfers data for its stated features and does not sell it, use it for unrelated purposes, or use it for lending or credit decisions. [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/policies)

**Remote hosted code** — Select **No** for the verified build. Its executable logic, including the editor bridge, is bundled. GitHub responses and avatars are data. [Manifest V3 requirements](https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements)

**Listing and distribution** — Choose **Developer Tools**, **English**, and **Free**. Use **Public** when the release hold is lifted. Select regions covered by your intended distribution and any permission conditions. Use the policy and support URLs above. Verify the publisher contact email, enable 2-Step Verification, and complete any identity or trader-status fields that apply. [Account setup](https://developer.chrome.com/docs/webstore/set-up-account) · [2-Step Verification](https://developer.chrome.com/docs/webstore/program-policies/two-step-verification) · [Distribution settings](https://developer.chrome.com/docs/webstore/cws-dashboard-distribution)

## Pre-publishing verification

At source commit [`5c18b47`](https://github.com/chimataraghuram/Aqua/commit/5c18b47), full and production-only npm audits reported zero known vulnerabilities. Type checking, lint, and all 79 automated tests passed. The existing Chrome ZIP's packaged manifest and checksum were verified. The live goodbye page and deployment passed. This pass did not repeat production OAuth, new submissions on all four services, or a full uninstall cycle. Publisher dashboard settings remain unverified. The upload stays on hold while platform permission and artwork distribution rights are pending.

## Reviewer walkthrough

1. Pin Aqua and select **Connect with GitHub**. Aqua opens its dedicated verification page. Explicitly select **Copy Code & Continue to GitHub**, or copy the displayed code manually, then authorise on GitHub. The code is not sent by SMS or email. Return to Aqua to choose a destination after sign-in finishes.
2. Open **Create new** and check that the visibility dropdown defaults to **Public (recommended)** and offers **Private**. Under **Use existing**, choose a disposable repository. Aqua discloses accepted-code uploads, root README replacement, and public visibility beside **Link repository**. The About option starts selected. Turn it off to keep the repository’s existing About details. Selecting a repository leaves capture inactive until you click **Link repository**. Verify that capture then becomes available and that switching destinations requires confirmation.
3. Submit a rejected answer on a supported practice page and confirm GitHub receives no source file. Submit a fresh accepted answer and open the result from Aqua's status pill. Compare the file with the editor source, then re-submit the same question to check the existing-solution message.
4. Test an unlinked session and an unrelated website. On a second browser, connect to the same repo and branch and verify the original solve dates are visible. Log out and verify that the local GitHub connection, history, pending code, and cached progress clear. Uninstalling also clears preferences. GitHub files stay in the repository.

Provide test-only access through the dashboard if a reviewer needs it. Keep passwords and personal access tokens out of GitHub, issue templates, the extension ZIP, and public notes. [Publishing and test instructions](https://developer.chrome.com/docs/webstore/publish)

## Before submitting

- **Platform terms.** Confirm that the exact submission-capture behavior is permitted for each integration included in the Store package. User initiation and accepted-verdict gating explain how Aqua works. They do not establish platform authorization. Record the basis for keeping each integration, such as written permission, an approved integration, or qualified legal advice. Hold submission while this is unresolved. [Chrome Web Store Developer Agreement](https://developer.chrome.com/docs/webstore/program-policies/terms) · [LeetCode](https://leetcode.com/terms/) · [GeeksforGeeks](https://www.geeksforgeeks.org/legal/terms-of-use/) · [CodeChef](https://www.codechef.com/terms) · [HackerRank](https://www.hackerrank.com/about-us/terms-of-service)
- **Release provenance.** Build from the approved final commit. Record the full SHA and ZIP checksum, inspect the generated manifest and contents, and test and upload that exact artifact. A GitHub release with the same version number can contain an older build. Run a dependency scan on the final tree and retain its result with the release checks.
- Use your own Aqua logo and screenshots or assets you have permission to distribute. Aqua ships platform compatibility icons, and an original Privacy Zone illustration.
- A live test verified one accepted submission from each supported judge in the [test repo](https://github.com/chimataraghuram/testing). When the upload ZIP changes, smoke-test the changed surfaces from the unpacked build. Verify store-delivered updates after a prior store version exists.
- Check the store icon and screenshots on [Aqua’s Chrome Web Store listing](https://chromewebstore.google.com/detail/ihemjdjhpfjjmemggbpdpiajijhaonbi).
