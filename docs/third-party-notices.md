# Third-Party Notices

**Aqua by TechBoy** is built with open-source software. Below are the runtime and development dependencies listed in `package.json` along with their respective licenses.

---

## Runtime Dependencies

| Package | Version | License | Repository / Notes |
| :--- | :--- | :--- | :--- |
| `react` | `^19.1.1` | MIT | [facebook/react](https://github.com/facebook/react) — UI rendering for Popup and Options pages |
| `scheduler` | Transitive | MIT | React DOM runtime scheduling |
| `react-dom` | `^19.1.1` | MIT | [facebook/react](https://github.com/facebook/react) — DOM bindings for React |

---

The browser bundles include the runtime license texts in `THIRD-PARTY-NOTICES.txt`. Aqua includes its Privacy Zone illustration and uses third-party names and compatibility icons to identify supported services. See the [disclaimer](disclaimer.md) for affiliation information.

## Development & Build Dependencies

| Package | Version | License | Purpose |
| :--- | :--- | :--- | :--- |
| `vite` | `^7.1.5` | MIT | Extension bundling and multi-browser builds |
| `@vitejs/plugin-react` | `^5.0.2` | MIT | React Fast Refresh & JSX transform |
| `typescript` | `^5.9.2` | Apache-2.0 | Static type checking |
| `vitest` | `^5.1.2` | MIT | Unit testing framework |
| `eslint` | `^9.35.0` | MIT | JavaScript / TypeScript linting |
| `@eslint/js` | `^9.35.0` | MIT | ESLint core ruleset |
| `typescript-eslint` | `^8.42.0` | MIT | TypeScript ESLint parser & plugin |
| `globals` | `^16.3.0` | MIT | Global identifier definitions for ESLint |
| `@types/chrome` | `^0.0.320` | MIT | TypeScript definitions for Chrome Extension APIs |
| `@types/node` | `^26.6.3` | MIT | TypeScript definitions for Node.js |
| `@types/react` | `^19.1.12` | MIT | TypeScript definitions for React |
| `@types/react-dom` | `^19.1.9` | MIT | TypeScript definitions for React DOM |

---

## External APIs & Platforms

- **GitHub REST API** (`api.github.com`) & **GitHub OAuth** (`github.com`)
- **Shields.io** (`img.shields.io`) — Used only in repository `README.md` badges (not bundled in the extension).
