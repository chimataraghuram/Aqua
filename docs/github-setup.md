# GitHub Setup Guide

Aqua connects directly from your browser to GitHub's official REST API—no third-party server is involved. You can connect using either a **Personal Access Token (PAT)** or **GitHub OAuth Device Flow**.

---

## Option A: Personal Access Token (Recommended for Beginners)

1. Sign in to GitHub and go to **Settings → Developer settings → Personal access tokens → Tokens (classic)**.
2. Click **Generate new token (classic)**.
3. Give it a note like `Aqua Code Sync` and choose an expiration date.
4. Select the **`repo`** scope (required to create/push to private and public repositories; if you only use public repos, `public_repo` is sufficient).
5. Click **Generate token** and copy it.
6. Open Aqua **Settings**, paste the token in **Personal Access Token**, and click **Connect**.

> **Security Tip:** Never share your token in screenshots, issues, or public repos. Aqua stores it locally in `chrome.storage.local`.

---

## Option B: GitHub OAuth Device Flow

1. In GitHub **Settings → Developer settings → OAuth Apps**, create a new OAuth App with **Enable Device Flow** checked.
2. Copy the **Client ID** (no Client Secret is needed or stored).
3. Paste the Client ID into Aqua **Settings → GitHub OAuth Client ID** and click **Connect with GitHub**.
4. Authorize the app in the GitHub tab that opens.

---

## Protected Branches (Auto-PR Mode)

If your selected branch (such as `main`) has branch protection rules enabled, Aqua will automatically:
1. Create a new branch `aqua/<problem-slug>-<id>`.
2. Push your solution and problem `README.md` to that branch.
3. Open a **Pull Request** against your target branch so you can review and merge it cleanly.
