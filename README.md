# EstatePal Admin Console

Vite + React admin for EstatePal (listings, proofs, users, ID verification).

## Fix for “Page not found” (SPA / PWA)

This app is a single-page app. **Every path must serve `index.html`.**

Already included:

- `vercel.json` — rewrites all routes to `/index.html`
- `public/_redirects` — Netlify-style SPA fallback
- Soft in-app Not Found page (no dead end)
- 401 session expiry navigates to `/login` without hard-breaking hosts

### Deploy checklist

**Vercel:** root = this folder, build `npm run build`, output `dist`. `vercel.json` is used automatically.

**Netlify:** publish `dist`, redirects file is in `public/_redirects` (copied into dist on build if you also place it in `public`).

**Any static host:** configure “SPA fallback” / “rewrite all to index.html”.

**PWA (Add to Home Screen):** after SPA rewrites are live, install again. Without rewrites, deep links and refresh always show host 404.

## Setup

```bash
npm install
npm run dev
```

API URL: `src/api/config.js` → `API_BASE_URL`.

Admin login requires a user with `role: admin` on the backend.

## Workflow

| Area | Actions |
|------|---------|
| Dashboard | Pending proofs, listings, IDs at a glance |
| Listings | Approve / reject / edit / delete / **Remind users** / **Reopen** sold-unavailable |
| Proofs | Approve or reject payment proofs (listings + connections) |
| Users | Roles, identity status |
| Verifications | Review ID submissions |

## Build

```bash
npm run build
```
