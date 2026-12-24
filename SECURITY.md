# Security Policy — Aqua by TechBoy

## Supported Versions

| Version | Supported |
| :--- | :---: |
| Latest publicly released version | Security reports accepted |
| `1.5.0` development source | Under active development; not a Store release claim |

---

## Reporting a Vulnerability

If you discover a security vulnerability in **Aqua**, please **do not** disclose it publicly in GitHub Issues or Pull Requests.

Instead, report it privately:
- **Email:** `techboy02a@gmail.com`
- **Subject:** `[SECURITY] Aqua Extension Vulnerability Report`

Please include:
1. A clear description of the vulnerability and potential impact.
2. Steps to reproduce (without including real GitHub tokens or private repository data).
3. Affected browser/version if applicable.

We aim to acknowledge reports within **72 hours** and work with you on a coordinated fix before public disclosure.

---

## Security Architecture & Practices

- **No Backend Server**: Aqua runs 100% client-side inside your browser. There is no intermediate server handling your GitHub tokens or source code.
- **Browser permissions**: The Chrome manifest requests `storage`, `alarms`, `notifications` and `activeTab`, plus host access for supported coding sites and GitHub. It does not request `clipboardWrite` or `offscreen`. Verification codes are copied only after an explicit user action; Aqua never reads the clipboard. [Permission and code references](docs/permissions-reference.md)
- **No Secret Embedding**: Aqua ships a public GitHub OAuth client ID and supports a custom Client ID. No OAuth client secrets are embedded in the extension bundle.
- **No `innerHTML` Sinks in Content Script**: DOM updates in the injected push pill use `createElement` and `textContent` / `replaceChildren`.
- **Credential Handling**: Chrome restricts local storage to trusted extension contexts. The worker validates message senders and payloads. Tokens do not appear in UI responses or site scripts.

---

## User Best Practices

- If a device is lost or compromised, revoke Aqua under **GitHub Settings → Applications → Authorized OAuth Apps**.
