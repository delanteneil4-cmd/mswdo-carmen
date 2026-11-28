# MSWDO Carmen, Cebu Public System

A responsive public website and demo administrator dashboard for the Municipality of Carmen, Cebu Social Welfare and Development Office.

## Features

- Public Homepage, Services, Announcements, and About pages
- Admin-only login and content dashboard
- Create and delete services and announcements
- Edit homepage and about content
- Sector-based application modal before opening the external Carmencebu MSWDO portal
- Mobile-responsive navigation and accessible modal controls

## Demo credentials

- Username: `admin`
- Password: `admin123`

Change these credentials before production use.

## Run locally

```powershell
npm.cmd install
npm.cmd run dev
```

Open the local URL shown by Vite. The public site does not require login.

## Build

```powershell
npm.cmd run build
npm.cmd run preview
```

The production files are generated in `dist/`.

## Cloudflare Pages deployment

1. Push this project to GitHub or GitLab.
2. In Cloudflare dashboard, create a Pages project and connect the repository.
3. Set build command to `npm run build`.
4. Set build output directory to `dist`.
5. Deploy.

For SPA route refreshes, add a Cloudflare Pages `_redirects` rule:

```text
/* /index.html 200
```

## Important production note

This starter stores demo content and session state in browser storage. It is suitable for a UI prototype, not as a shared database-backed system. Before public use, replace browser storage and demo authentication with Cloudflare D1/KV plus secure server-side authentication and Cloudflare Pages Functions or Workers.

## Supabase setup

1. Create a Supabase project.
2. Open the SQL Editor and run `supabase-schema.sql`.
3. Create `.env.local` from `.env.example`:
   ```text
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
   ```
4. In Supabase Authentication, create the administrator account.
5. Add the same environment variables to Vercel under Project Settings → Environment Variables.
6. Redeploy the project.

The system uses the `site_content` table to share Homepage, Services, Announcements, and About updates across all devices.
