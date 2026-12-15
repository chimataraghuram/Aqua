# GitHub Setup Guide

Aqua connects directly from your browser to GitHub's official REST API—no third-party server is involved. Connect using **GitHub OAuth Device Flow**.

---

## GitHub OAuth Device Flow

1. Click **Connect with GitHub** from the popup or Aqua Hub. Aqua provides the public client ID for its OAuth app.
2. Complete GitHub authorization. If GitHub asks for a device code, paste the code Aqua attempted to copy or use the code displayed in the system notification.
3. Aqua opens Aqua Hub. Review your chosen account, repository, and branch before enabling auto-sync.

The OAuth flow requests GitHub’s `repo` scope to support private repos and repository operations. If you operate your own GitHub OAuth app, enable Device Flow and enter its public Client ID in Aqua Hub. Aqua does not need its client secret.

## Protected Branches (Auto-PR Mode)

If your selected branch (such as `main`) has branch protection rules enabled, Aqua will automatically:
1. Create a new branch `aqua/<problem-slug>-<id>`.
2. Push your solution and problem `README.md` to that branch.
3. Open a **Pull Request** against your target branch so you can review and merge it cleanly.
