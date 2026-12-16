# GitHub Setup Guide

Aqua connects directly from your browser to GitHub's official REST API—no third-party server is involved. Connect using **GitHub OAuth Device Flow**.

---

## GitHub OAuth Device Flow

1. Click **Connect with GitHub** from the popup or the Aqua page. Aqua provides the public client ID for its OAuth app.
2. Complete GitHub authorization. If GitHub asks for a device code, paste the code Aqua attempted to copy or use the code displayed in the system notification.
3. Aqua opens the Aqua page. Review your account and choose a repository and branch. Linking that destination starts auto-sync and lets Aqua replace and maintain that branch’s root README. Anyone can see synced files in a public repository.

If the system notification is hidden, reopen the Aqua popup or return to the Aqua page while sign-in is pending. Both show the active verification code with a **Copy code** button. The notification also offers **Copy code** on browsers that support notification actions.

GitHub sign-in lets Aqua list accounts’ repositories and branches, check for existing solutions, and write accepted code, README files, and progress. Aqua can also create a repository or open a pull request when GitHub branch rules require one.

GitHub’s OAuth App `repo` scope can authorize access to other public and private repositories the account can access. Choosing a repository in Aqua sets its working destination and GitHub still grants the broader scope. Aqua uses the broader scope to support private repositories alongside public ones. You can revoke the grant in **GitHub Settings → Applications → Authorized OAuth Apps**. [GitHub OAuth scopes](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps)

If you operate your own GitHub OAuth app, enable Device Flow and enter its public client ID in the Aqua page. Aqua does not need its client secret.

## Protected Branches (Auto-PR Mode)

If your selected branch (such as `main`) has branch protection rules enabled, Aqua will automatically:
1. Create a new branch `aqua/<problem-slug>-<id>`.
2. Push your solution and problem `README.md` to that branch.
3. Open a **Pull Request** against your target branch so you can review and merge it cleanly.
