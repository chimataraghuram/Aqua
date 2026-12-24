# Privacy Policy — Aqua by TechBoy

**Effective date:** 15 December 2026

Aqua is a free, ad-free extension built by an Indian student developer. It saves accepted coding-practice solutions to a GitHub repository you choose. Aqua has no developer-operated backend, analytics, advertising trackers, or telemetry. The developer does not receive or sell your data. The extension processes the information below on your device and sends the data needed for sign-in and sync directly to GitHub.

## Data Aqua reads

Auto-sync is on for LeetCode, GeeksforGeeks, CodeChef, and HackerRank. It starts when you connect GitHub and link a repository and branch in the Aqua page. When you create a repository in the Aqua page, Public is selected by default so you can share your solutions and their commit history. Anyone can view files and commits Aqua writes to a public repository. Public visibility lets friends or recruiters review your solutions and commit history in one place. Eligible commits can appear on your GitHub profile under GitHub’s contribution rules. The default applies only when creating a new repository. Linking an existing repository does not change its visibility. GitHub decides which commits appear on your contribution graph. Private contributions may also appear as anonymized counts if enabled on your GitHub profile. You can choose Private before creating a repository to restrict access. [GitHub contribution settings](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings)

During auto-sync, Aqua reads your editor source when you press Submit on a LeetCode, GeeksforGeeks, CodeChef or HackerRank problem page. On LeetCode and HackerRank, Aqua can also read the source code field from the submission your browser sends to that platform. It waits for an accepted verdict before uploading. It handles the problem title, platform, identifier, link, difficulty, language, optional tags, and solve time. It does not upload the full problem statement. On a supported problem page, Aqua also checks for an existing file before it syncs.

Aqua uses the committed address of the active tab to choose its popup view. An unrelated website shows Privacy Zone. Aqua does not collect your browsing history, search text, or page content on those sites.

## Data shared with GitHub

The purpose of managed README generation is to present coding practice as a structured, shareable portfolio. It is not a separate analytics or recruitment service. Aqua intentionally maintains a structured root README so students can turn accepted solutions into a recruiter-readable coding portfolio. Platform and problem organization, solve totals, difficulty and progress help visitors understand coding practice without visiting each coding platform. Linking replaces the existing root README on the selected branch; earlier committed versions remain in Git history. Use a dedicated practice repository if you want to preserve an existing README.


- **GitHub authentication.** Selecting **Connect with GitHub** opens Aqua's dedicated verification page. An explicit **Copy Code & Continue to GitHub** action copies the displayed code and opens GitHub. The code is not sent by SMS or email. OAuth Device Flow sends the app's client ID and requested GitHub `repo` scope to GitHub. Access tokens and optional refresh credentials stay in browser extension storage and are not returned to Aqua's UI or site scripts.
- **Scope of the GitHub grant.** The `repo` grant supports public and private repository operations. GitHub can authorize access to multiple repositories the connected account can access. Aqua lists repositories for selection and uses the linked destination for automatic sync. The destination setting does not limit the token itself. [GitHub OAuth scopes](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps)
- **Repository synchronization.** Aqua reads repository and branch information and checks code paths and README links for existing solutions. When you link your repository and branch, Aqua sets up platform folders, saves solutions, and replaces and maintains the linked branch’s root README. The managed README groups solutions by problem and platform so visitors can browse your practice. Aqua offers to set the repository-wide About description, website link, and topics to identify its role and the supported platforms. This option is selected by default when creating, linking, or switching a repository. It can replace existing About details and topics. Turn it off before confirming to keep those values. If a branch is protected, Aqua can open a pull request to hold the changes.
- **Progress.** Aqua writes a progress file in `.aqua/progress/` inside the selected repo. It contains problem metadata, solution paths and dates, and follows the repo's visibility. Aqua reads the selected repo at browser startup, periodically while the browser is running, and when the regular popup refreshes. This scheduled read is independent of the website in the active tab. Opening Privacy Zone does not trigger a progress refresh.
- **Profile image.** The Aqua page loads the connected account's avatar from GitHub. GitHub serves this image through its avatar infrastructure. Normal external links open their respective websites in the browser. Generated READMEs also include public badge and image URLs that GitHub may fetch when rendering the page.

Aqua sends solution and account data directly to GitHub for synchronization. Aqua's maintainer does not receive that data, sell it, or use it for advertising or profiling.

## Local data and controls

Pending retries may retain full solution code in this browser. They have no automatic expiry and can remain until the sync succeeds or you clear the pending data, disconnect, or uninstall.

Extension updates preserve this local data. Repository recovery validates the selected repository and branch, and queued solutions stay bound to the account, repository, and branch where they were captured. If GitHub rejects saved credentials, reauthorizing the same account keeps that destination and resumes eligible retries.

Aqua stores your preferences, chosen repository and branch, GitHub username and access token, and recent sync history in this browser. History and pending retries may include solution code. A local progress cache keeps the popup usable while GitHub is unavailable. During OAuth, a temporary device code is stored until the process finishes or expires. Aqua uses Chrome’s notification permission to show the user-facing verification code while GitHub is open, so you can finish signing in without returning to the Aqua popup. Aqua does not automatically access or modify your clipboard. A GitHub verification code is copied only when you explicitly select a **Copy code** action in Aqua, and Aqua never reads your clipboard.

- **Log out or disconnect** clears the saved GitHub account and token, linked repository and branch, sync history, pending solutions, and cached progress in this browser. Aqua keeps general preferences such as theme. Files already written to GitHub stay there.
- **Uninstalling Aqua** automatically clears its extension storage. The goodbye page opens after removal and has no access to that storage. Files, branches, pull requests and progress already written to GitHub remain there. You can delete those on GitHub and revoke the GitHub app or token from your account settings.
## Chrome permissions

- **Storage** keeps settings, credentials, sync records, and the progress cache locally. **Alarms** resume authorization checks and refresh linked-repository progress.
- **Notifications** display the GitHub verification code and sync results. Aqua does not require a dedicated clipboard access permission; copying is an explicit user action from the verification page and uses the browser's normal page API.
- **Active tab** supplies the committed page address to select the regular popup or Privacy Zone.
- **Host access** covers supported practice sites, GitHub sign-in, and GitHub’s repository API. Content scripts run on the supported practice routes. [Permission reference](docs/permissions-reference.md)

## Chrome Web Store Limited Use

Aqua's use and transfer of information received through Google and Chrome APIs adheres to the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/policies), including the Limited Use requirements.

## Contact

For privacy questions, email **techboy02a@gmail.com**. For general help, see [Aqua support](docs/support.md). Keep tokens, private source code and other sensitive details out of public issues.
