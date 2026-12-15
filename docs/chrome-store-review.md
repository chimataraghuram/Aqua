# Chrome Web Store review notes

## Upload

Run `npm ci` and `npm run package:chrome` with Node 22.12+ and PowerShell 7. The script creates `dist/Aqua-Chrome-1.0.0.zip` and a separate SHA-256 checksum. Upload only the ZIP. Chrome Web Store handles signing, so do not add SSH credentials, a signing key, or a GitHub token to the package.

- **Single purpose** — Save accepted coding-practice solutions to a GitHub repository the user chooses.
- **Privacy policy** — [Aqua Privacy Policy](https://github.com/chimataraghuram/Aqua/blob/main/PRIVACY.md). Use the live URL after the release branch is merged.
- **Support** — [Aqua GitHub issues](https://github.com/chimataraghuram/Aqua/issues).
- **Distribution** — Free. Choose the intended regions, set the primary category and language, and complete the publisher's contact and verification fields.
- **Privacy disclosure** — Use the dashboard definitions to disclose the GitHub account identifier and authentication information, editor source and problem metadata, and the submission activity used to detect acceptance. Account credentials and solution data go directly to GitHub. The active-tab address controls Privacy Zone. See the [permission justifications](permissions-reference.md) for the manifest grants.
- **Remote code** — Aqua ships its executable code in the ZIP. GitHub responses, the profile image, and links are data or navigation. The packaging check verifies local entry points and fails on remote script tags or dynamic JavaScript evaluation in the compiled ZIP contents. [Chrome Manifest V3 requirements](https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements)

## Reviewer walkthrough

1. Pin Aqua and click **Connect with GitHub**. Copy the displayed device code if GitHub requests it. Complete authorization. Aqua Hub opens after connection. A fine-grained token scoped to one test repository is also supported.
2. Select a disposable GitHub repository and branch. Before opting in, no submission observer or uploader should run. Choose **Allow GitHub uploads and enable auto-sync** to activate uploads and the managed README for that destination.
3. Submit a rejected answer on a supported practice page and confirm GitHub receives no source file. Submit a fresh accepted answer and open the result from Aqua's status pill. Compare the file with the editor source, then re-submit the same question to check the existing-solution message.
4. Test a disabled platform, a paused session, and an unrelated website. On a second browser, connect to the same repo and branch and verify the original solve dates are visible. In Aqua Hub, **Clear local Aqua data** removes browser data while leaving GitHub files intact.

Provide test-only access through the dashboard if a reviewer needs it. Keep passwords and personal access tokens out of GitHub, issue templates, the extension ZIP, and public notes. [Publishing and test instructions](https://developer.chrome.com/docs/webstore/publish)

## Before submitting

- Verify redistribution rights for the final logo, platform artwork, privacy illustration and the Hello and Welcome animation assets. Use original or documented licensed replacements if rights are unclear.
- Repeat the walkthrough against actual coding judges with disposable accounts and check an update from the previous installed version in Chrome Stable. A fixture run verifies compiled extension behavior without authenticating or submitting to external sites.
- Add the store icon and screenshots. When the direct Aqua listing URL exists, replace the store update links that currently point to the project’s installation instructions.
