# Getting Started with Aqua

Once you have installed Aqua ([Installation Guide](installation.md)), follow these steps to start syncing your coding solutions automatically.

---

## Step 1: Open Aqua

1. Pin **Aqua** from your browser’s extensions menu, then click its toolbar icon.
2. Click **Connect with GitHub**. On Aqua's dedicated verification page, select **Copy Code & Continue to GitHub**, then approve Aqua on GitHub. Copying requires this explicit action. The code is displayed in Aqua, not sent by SMS or email; copy it manually if the copy control is unavailable.
3. Aqua opens the **Aqua** page after GitHub confirms the connection. Choose a repository and branch, then review the upload details.

---

## Step 2: Connect GitHub

If you open the **GitHub Connection** card in the Aqua page directly, you can also connect from there:
- **GitHub OAuth Device Flow**: Use **Connect with GitHub**. Aqua supplies its OAuth client ID by default.

See [GitHub Setup](github-setup.md) for detailed connection steps.

---

## Step 3: Create or Select a Repository

In the **Repository** card:
- **Create New Repository**: Enter a name (for example, `DSA-Solutions`), choose **Private** or **Public**, and click **Create**. Public is selected by default. Anyone can see synced solutions in a public repository. Choose Private before creating it to restrict access. Aqua selects the new repository automatically, switches to **Use existing**, and prepares the progress README and folders in the background.
- **Or Select Existing**: Pick one of your existing repositories and branch (for example, `main`).

Choose a repository in the Repository card and click **Link repository**. Aqua starts with the repository’s default branch. Use the branch dropdown to change it if needed. All supported platforms sync automatically after linking. Aqua manages the linked branch’s root README, and any previous README remains in Git history. A public repository makes the saved files visible to anyone.

To change the destination later, choose another repository in the same dropdown, click **Switch repository**, and confirm. The Repository card shows progress while Aqua checks the branch and prepares the destination.

---

## Step 4: Solve & Sync!

1. Open any regular practice problem on **LeetCode**, **GeeksforGeeks**, **CodeChef**, **HackerRank** or **Codeforces**. Codeforces contest, virtual, Gym, group and mashup submissions are excluded.
2. Submit an accepted solution.
3. Watch the floating **Aqua** pill:
   - `Syncing…` → `✓ Synced`
   - Click `✓ Synced` right away to open your new file on GitHub!

## Use Aqua in another browser

Update Aqua in both browsers, connect the same GitHub account, and select the same repository and branch in each. The regular popup checks GitHub when it opens and about every 20 seconds while it stays visible. It waits for the first check before showing a reminder to solve a problem today. Aqua also refreshes progress at browser startup and periodically in the background.

Aqua shares older local solves when it can verify their destination and original date. If those solves are missing after you update, open Aqua once in the browser that originally synced them. Pull-request progress appears on your other browsers after the PR merges into the linked branch.

On a supported problem page, Aqua checks the linked branch for an existing solution. Click **Already solved** to open the saved file. If you submit that problem again, Aqua skips the upload and leaves your streak as it was.
