# GitHub Setup Guide

Aqua connects directly from your browser to GitHub's official REST API—no third-party server is involved. Connect using **GitHub OAuth Device Flow**.

---

## GitHub OAuth Device Flow

1. Click **Connect with GitHub** from the popup or the Aqua page. Aqua provides the public client ID for its OAuth app.
2. Aqua opens its dedicated verification page. Select **Copy Code & Continue to GitHub**, then complete GitHub authorisation. Copying happens only after you explicitly select that action. If copying is unavailable, select and copy the displayed code manually. The code is not sent by SMS or email.
3. Aqua opens the Aqua page. Review your account and choose a repository and branch. Linking that destination starts auto-sync and lets Aqua replace and maintain that branch’s root README. Anyone can see synced files in a public repository.

If the system notification is hidden, reopen the Aqua popup or return to the Aqua page while sign-in is pending. Both show the active verification code with a **Copy code** button. The notification also offers **Copy code** on browsers that support notification actions.

GitHub sign-in lets Aqua list accounts’ repositories and branches, check for existing solutions, and write accepted code, README files, and progress. Aqua can also create a repository or open a pull request when GitHub branch rules require one.

GitHub’s OAuth App `repo` scope can authorize access to other public and private repositories the account can access. Choosing a repository in Aqua sets its working destination and GitHub still grants the broader scope. Aqua uses the broader scope to support private repositories alongside public ones. You can revoke the grant in **GitHub Settings → Applications → Authorized OAuth Apps**. [GitHub OAuth scopes](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps)

If you operate your own GitHub OAuth app, enable Device Flow and enter its public client ID in the Aqua page. Aqua does not need its client secret.


## Why Aqua manages your coding portfolio

Aqua intentionally maintains a structured root README so students can turn accepted solutions into a recruiter-readable coding portfolio. Platform and problem organization, solve totals, difficulty and progress help visitors understand coding practice without visiting each coding platform. Linking replaces the existing root README on the selected branch; earlier committed versions remain in Git history. Use a dedicated practice repository if you want to preserve an existing README.

New repositories default to Public to make a portfolio shareable with recruiters and peers. Anyone can view public solutions and progress; choose Private before creation if you prefer restricted access. Existing repository visibility is unchanged. Automatic commits can contribute to the GitHub contribution graph when they meet GitHub's eligibility rules; public visibility is not required and contributions are not guaranteed. Private contribution counts can also be displayed through GitHub profile settings.

[GitHub contribution rules](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/troubleshooting-missing-contributions)

## Protected Branches (Auto-PR Mode)


If your selected branch (such as `main`) has branch protection rules enabled, Aqua will automatically:
1. Create a new branch `aqua/<problem-slug>-<id>`.
2. Push your solution and problem `README.md` to that branch.
3. Open a **Pull Request** against your target branch so you can review and merge it cleanly.
