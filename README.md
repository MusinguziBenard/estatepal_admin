# EstatePal Admin Dashboard

Full React admin console for the EstatePal land & sugarcane marketplace.

**API:** `https://estatepal-backend.onrender.com`  
(change in `src/api/config.js` only)

## Features

- **Login** — phone or email + password (admin role required)
- **Dashboard** — live stats, pending proofs, listings to review, ID verifications
- **Listings** — filter by status, search, view details/images, approve, reject with reason
- **Payment Proofs** — list pending proofs, verify or reject
- **Users** — search, change role (user/admin), set identity status
- **ID Verifications** — review national ID photos, verify or reject
- **Mobile responsive** — collapsible sidebar, touch-friendly tables & modals

## Quick start

```bash
cd estatepal-dashboard   # or dash/
npm install
npm run dev
```

Open http://localhost:5173

## Build for production

```bash
npm run build
# output in dist/ — deploy to Vercel, Netlify, Cloudflare Pages, etc.
```

## Project structure

```
src/
  api/
    config.js      ← single API URL
    client.js      ← axios instance + auth interceptor
    admin.js       ← all admin API calls
  components/
    Layout.jsx     ← sidebar + top bar
    ui.jsx         ← Button, Modal, Table, Badge, etc.
  context/
    AuthContext.jsx
  pages/
    Login.jsx
    Dashboard.jsx
    Listings.jsx
    Proofs.jsx
    Users.jsx
    Verifications.jsx
  utils/
    format.js      ← UGX, dates, status colors
  App.jsx
  main.jsx
  index.css
```

## Auth

Uses the same `/auth/login` endpoint as the mobile app.  
Only users with `role === "admin"` can enter the dashboard.

Admin phones are configured on the backend via `ADMIN_PHONES` env var.
"# estatepal_admin" 
