# Chrome Web Store review notes

## Upload

Run `npm ci` and `npm run package:chrome` with Node 22.12+ and PowerShell 7. The script creates `dist/Aqua-Chrome-1.0.0.zip` and a separate SHA-256 checksum. Upload only the ZIP. Chrome Web Store handles signing, so do not add SSH credentials, a signing key, or a GitHub token to the package.

- **Single purpose** — Save accepted coding-practice solutions to a GitHub repository the user chooses.
- **Privacy policy** — [Aqua Privacy Policy](https://github.com/chimataraghuram/Aqua/blob/main/PRIVACY.md). Use the live URL after the release branch is merged.
- **Support** — [Aqua GitHub issues](https://github.com/chimataraghuram/Aqua/issues).
- **Distribution** — Free. Choose the intended regions, set the primary category and language, and complete the publisher's contact and verification fields.
- **Privacy disclosure** — Use the dashboard definitions to disclose GitHub account identifiers and authentication information, submitted source code and problem metadata, and the website activity used to detect acceptance. Explain that the committed active-tab address controls Privacy Zone locally. The developer does not receive this data. GitHub receives authentication and sync data. See the [permission justifications](permissions-reference.md) for every grant in the ZIP.
- **Publisher checklist** — Confirm publisher registration and 2-Step Verification, provide current contact details, and choose the listing category, language, visibility, and regions. Complete the Privacy practices and Test instructions tabs before submitting for review. [Publishing guide](https://developer.chrome.com/docs/webstore/publish)
- **Remote code** — Aqua ships its executable code in the ZIP. GitHub responses, the profile image, and links are data or navigation. The packaging check verifies local entry points and fails on remote script tags or dynamic JavaScript evaluation in the compiled ZIP contents. [Chrome Manifest V3 requirements](https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements)

## Store listing disclosure

Show this before install alongside the privacy policy and complete the dashboard declarations using the actual behavior of the final ZIP:

> Aqua connects to GitHub to save accepted coding solutions to the repository and branch you choose. After you link a destination, Aqua reads editor code when you submit on supported practice pages and sends accepted code and problem details to GitHub. It replaces and maintains the linked branch’s root README. The option to set or replace the repository’s About description, website link, and topics is on by default and can be turned off before you confirm. New repositories default to Public, where anyone can see the synced files. Aqua uses a notification and can write the one-time sign-in code to your clipboard. Aqua has no developer-operated backend, advertising, or telemetry.

The listing and onboarding should make these uses clear before the user authorizes GitHub or links a repository. A privacy policy alone does not replace prominent disclosure and informed consent. [Chrome Web Store disclosure requirements](https://developer.chrome.com/docs/webstore/program-policies/disclosure-requirements)

## Reviewer walkthrough

1. Pin Aqua and click **Connect with GitHub**. If GitHub requests the device code, paste it from the clipboard or use the code from Aqua's system notification. Complete authorization. The Aqua page opens while your GitHub profile loads. Repository selection becomes available when sign-in finishes.
2. Open **Create new** and check that the visibility dropdown defaults to **Public (recommended)** and offers **Private**. Under **Use existing**, choose a disposable repository. Aqua discloses accepted-code uploads, root README replacement, and public visibility beside **Link repository**. The About option starts selected. Turn it off to keep the repository’s existing About details. Selecting a repository leaves capture inactive until you click **Link repository**. Verify that capture then becomes available and that switching destinations requires confirmation.
3. Submit a rejected answer on a supported practice page and confirm GitHub receives no source file. Submit a fresh accepted answer and open the result from Aqua's status pill. Compare the file with the editor source, then re-submit the same question to check the existing-solution message.
4. Test an unlinked session and an unrelated website. On a second browser, connect to the same repo and branch and verify the original solve dates are visible. Log out and verify that the local GitHub connection, history, pending code, and cached progress clear. Uninstalling also clears preferences. GitHub files stay in the repository.

Provide test-only access through the dashboard if a reviewer needs it. Keep passwords and personal access tokens out of GitHub, issue templates, the extension ZIP, and public notes. [Publishing and test instructions](https://developer.chrome.com/docs/webstore/publish)

## Before submitting

- **Platform terms.** Confirm that the exact submission-capture behavior is permitted for each integration included in the Store package. User initiation and accepted-verdict gating explain how Aqua works. They do not establish platform authorization. Record the basis for keeping each integration, such as written permission, an approved integration, or qualified legal advice. Hold submission while this is unresolved. [Chrome Web Store Developer Agreement](https://developer.chrome.com/docs/webstore/program-policies/terms) · [LeetCode](https://leetcode.com/terms/) · [GeeksforGeeks](https://www.geeksforgeeks.org/legal/terms-of-use/) · [CodeChef](https://www.codechef.com/terms) · [HackerRank](https://www.hackerrank.com/about-us/terms-of-service)
- **Release provenance.** Build from the approved final commit. Record the full SHA and ZIP checksum, inspect the generated manifest and contents, and test and upload that exact artifact. A GitHub release with the same version number can contain an older build. Run a dependency scan on the final tree and retain its result with the release checks.
- Use your own Aqua logo and screenshots or assets you have permission to distribute. Aqua ships platform compatibility icons, and an original Privacy Zone illustration.
- A live test verified one accepted submission from each supported judge in the [test repo](https://github.com/chimataraghuram/testing). When the upload ZIP changes, smoke-test the changed surfaces from the unpacked build. Verify store-delivered updates after a prior store version exists.
- Add the store icon and screenshots. When the direct Aqua listing URL exists, replace the store update links that currently point to the project’s installation instructions.
