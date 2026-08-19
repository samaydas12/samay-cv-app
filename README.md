# Samay Das — Living CV (Next.js)

A real, database-backed version of the editable CV — Next.js frontend + API routes, GitHub-as-database for storage, server-side PIN authentication for edit access.

## Why this architecture
- **Lightweight**: no traditional database server to provision or pay for — the "database" is a single JSON file in the [`samay-cv-data`](https://github.com/samaydas12/samay-cv-data) repo, read/written via the GitHub Contents API. Every save is a git commit — free version history included.
- **Real security**: unlike the earlier client-side-only PIN check, the PIN is verified **on the server** (`app/api/auth/route.js`) and never shipped to the browser in any form. A signed, httpOnly session cookie (HMAC-SHA256) proves the browser unlocked edit mode; the write endpoint (`PUT /api/cv`) rejects requests without a valid cookie.
- **Anyone can view, only the owner can edit**: `GET /api/cv` is public (so the CV link works for recruiters); `PUT /api/cv` requires the session cookie.

## Structure
```
app/
  page.js                 → renders the CV app
  api/cv/route.js         → GET (public read) / PUT (session-protected write)
  api/auth/route.js       → POST checks PIN, issues session cookie
  globals.css             → design tokens (same changelog/ledger aesthetic)
components/
  CvApp.jsx                → the whole UI: view mode, edit mode, one-page print export
lib/
  github.js                → reads/writes data/cv.json in the samay-cv-data repo
  auth.js                  → PIN check + signed session token helpers
```

## Environment variables (set on the host, e.g. Render)
| Variable | Purpose |
|---|---|
| `GITHUB_TOKEN` | Fine-grained PAT, Contents: Read & write, scoped to `samay-cv-data` only |
| `GITHUB_OWNER` | `samaydas12` |
| `GITHUB_REPO` | `samay-cv-data` |
| `GITHUB_DATA_PATH` | `data/cv.json` |
| `EDIT_PIN` | The PIN required to unlock editing |
| `SESSION_SECRET` | Random string used to sign session cookies |

## Local development
```bash
npm install
npm run dev
```
Create a `.env.local` with the variables above before running.

## Deployment
Deployed on Render as a Node web service:
- Build command: `npm install && npm run build`
- Start command: `npm start`
