# Aqua by TechBoy — public metadata

This document is the source-of-truth draft for public listing and search metadata. It keeps the product name **Aqua** intact while making its purpose explicit.

## Canonical identity

- **Brand:** Aqua by TechBoy
- **Public title:** Aqua by TechBoy - Auto Sync Code to GitHub
- **Short name:** Aqua
- **Tagline:** Solve More. Code More. Manage Less.
- **Official repository:** https://github.com/chimataraghuram/Aqua
- **Chrome Web Store:** https://chromewebstore.google.com/detail/ihemjdjhpfjjmemggbpdpiajijhaonbi
- **Official website:** https://techboy.bbroot.com/
- **Aqua product page:** https://techboy.bbroot.com/aqua/
- **Documentation:** https://techboy.bbroot.com/aqua/docs/
- **Support:** https://techboy.bbroot.com/aqua/support/
- **Product email:** techboy02a@gmail.com

## Chrome Web Store listing draft

**Title:** Aqua by TechBoy - Auto Sync Code to GitHub

**Short description:** Auto-sync accepted solutions from LeetCode, GeeksforGeeks, CodeChef and HackerRank to GitHub. Free, ad-free and private.

**Detailed description:**

Aqua is a free, ad-free and tracker-free browser extension for students and developers. It syncs accepted solutions from LeetCode, GeeksforGeeks, CodeChef and HackerRank to a GitHub repository you choose, then organises the files and maintains a coding portfolio README.

Features include accepted-only synchronisation, GitHub device verification, repository and branch selection, coding statistics, portfolio generation and a Privacy Zone for non-coding pages. Aqua does not add advertising, analytics or tracking. Users stay in control of the selected GitHub destination and can review the extension's privacy policy and source code.

Suggested category: **Developer Tools**. Suggested screenshot themes: connect GitHub, choose a repository, accepted-only sync, generated portfolio, and Privacy Zone.

## Search language

Use these phrases naturally in documentation where they are accurate: LeetCode to GitHub, GeeksforGeeks to GitHub, CodeChef to GitHub, HackerRank to GitHub, automatic coding solution sync, coding portfolio generator, GitHub coding automation, coding extensions for students, free coding extensions, and privacy-focused browser extension.

## Manual publication tasks

The following require account or service access and are intentionally not automated here:

- Update the Chrome Web Store Developer Dashboard listing and screenshots.
- Set the GitHub repository About description, website and topics.
- Configure GitHub social preview artwork.
- TechBoy website SEO infrastructure is maintained separately; this release does not change its repository, DNS or Search Console.
- Publish any store or repository changes after review.

No ratings, installation counts, awards, analytics, tracking scripts or competitor claims are included.

## v1.5.0 release alignment

The manifest homepage points to the official Aqua product page. Runtime navigation uses `src/shared/identity.ts`; the approved GitHub privacy-policy and issue-support destinations remain unchanged. These are navigation links, not additional runtime network access.

The current GitHub About description already uses Aqua by TechBoy and describes accepted-only synchronization. Suggested About website: **https://techboy.bbroot.com/aqua/** (keep the Store link in the README). Suggested topics: retain the existing platform, browser-extension, coding-portfolio, privacy-focused and automation topics; consider `aqua` and `techboy` within GitHub's topic limit. Changes to About/settings are publisher actions, separate from the code PR.

GitHub social preview is a repository Settings upload, not a README meta tag. Use original approved Aqua/TechBoy artwork and verify the preview after upload. Existing hosted uninstall Open Graph metadata remains tied to its actual GitHub Pages URL; do not falsely canonicalize it to the product landing page. The supplied primary brand and original Aqua artwork are unchanged.

For the Store detailed-description draft and manual submission checklist, see [v1.5.0 release preparation](v1.5.0-release.md).
