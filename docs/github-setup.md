# GitHub Setup Guide

Aqua connects directly from your browser to GitHub's official REST API—no third-party server is involved. You can connect using either a **Personal Access Token (PAT)** or **GitHub OAuth Device Flow**.

---

## Option A: Fine-grained personal access token

1. Create or identify your solution repository on GitHub first.
2. Go to **Settings → Developer settings → Personal access tokens → Fine-grained tokens**.
3. Generate a token with an expiration date. Select the owner and only the solution repository.
4. Grant **Contents: Read and write**. If you use the protected-branch fallback, also grant **Pull requests: Read and write**. Repository administration is only needed for optional About and topic updates.
5. In Aqua Hub, expand **Connect with a fine-grained GitHub token**, paste the token, and click **Connect token**. Select the repository and branch, then enable auto-sync.

A repo-scoped token can be used with an existing repository. To create a new repository from Aqua, prefer GitHub OAuth or create the repo on GitHub before selecting it in Aqua. Keep tokens out of screenshots, issues, and commit messages.

## Option B: GitHub OAuth Device Flow

1. Click **Connect with GitHub** from the popup or Aqua Hub. Aqua provides the public client ID for its OAuth app.
2. Complete GitHub authorization. If a device code is needed, Aqua shows it in the popup.
3. Aqua opens Aqua Hub. Review your chosen account, repository, and branch before enabling auto-sync.

The OAuth flow requests GitHub’s `repo` scope to support private repos and repository operations. Use a fine-grained token for access limited to an individual repository. If you operate your own GitHub OAuth app, enable Device Flow and enter its public Client ID in Aqua Hub. Aqua does not need its client secret.

## Protected Branches (Auto-PR Mode)

If your selected branch (such as `main`) has branch protection rules enabled, Aqua will automatically:
1. Create a new branch `aqua/<problem-slug>-<id>`.
2. Push your solution and problem `README.md` to that branch.
3. Open a **Pull Request** against your target branch so you can review and merge it cleanly.
