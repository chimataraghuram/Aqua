# Getting Started with Aqua

Once you have installed Aqua ([Installation Guide](installation.md)), follow these steps to start syncing your coding solutions automatically.

---

## Step 1: Open Aqua

1. Pin **Aqua** from your browser’s extensions menu, then click its toolbar icon.
2. Click **Connect with GitHub**. Approve Aqua in the GitHub tab. If GitHub asks for a code, paste it from your clipboard or use the code in Aqua’s system notification.
3. Aqua opens **Aqua Hub** after GitHub confirms the connection. Choose a repository and branch, then review the upload details.

---

## Step 2: Connect GitHub

If you open the **GitHub Connection** card in Aqua Hub directly, you can also connect from there:
- **GitHub OAuth Device Flow**: Use **Connect with GitHub**. Aqua supplies its OAuth client ID by default.

See [GitHub Setup](github-setup.md) for detailed connection steps.

---

## Step 3: Create or Select a Repository

In the **Repository** card:
- **Create New Repository**: Enter a name (for example, `DSA-Solutions`), choose **Private** or **Public**, and click **Create**. Public is selected by default. Anyone can see synced solutions in a public repository. Choose Private before creating it to restrict access. Aqua selects the new repository automatically, switches to **Use existing**, and prepares the progress README and folders in the background.
- **Or Select Existing**: Pick one of your existing repositories and branch (for example, `main`).

Choose a branch where you want Aqua to manage the whole root README. Confirm the GitHub repository and branch in the Repository card. All four supported platforms sync automatically after linking. Any previous root README is linked from the generated catalog in Git history. A public repository makes the saved files visible to anyone.

---

## Step 4: Solve & Sync!

1. Open any problem on **LeetCode**, **GeeksforGeeks**, **CodeChef**, or **HackerRank**.
2. Submit an accepted solution.
3. Watch the floating **Aqua** pill:
   - `Syncing…` → `✓ Synced`
   - Click `✓ Synced` right away to open your new file on GitHub!

## Use Aqua in another browser

Update Aqua in both browsers, connect the same GitHub account, and select the same repository and branch in each. Aqua refreshes progress at browser startup, periodically, and in the regular popup. The regular popup shows your latest saved progress. Privacy Zone is shown on unrelated sites.

Aqua shares older local solves when it can verify their destination and original date. If those solves are missing after you update, open Aqua once in the browser that originally synced them. Pull-request progress appears on your other browsers after the PR merges into the linked branch.

On a supported problem page, Aqua checks the linked branch for an existing solution. Click **Already solved** to open the saved file. If you submit that problem again, Aqua skips the upload and leaves your streak as it was.
