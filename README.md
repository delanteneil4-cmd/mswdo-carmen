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

## Dynamic content with Cloudflare D1

1. Create a D1 database:
   ```powershell
   npx.cmd wrangler d1 create mswdo-carmen
   ```
2. Add the returned binding to `wrangler.toml`:
   ```toml
   [[d1_databases]]
   binding = "DB"
   database_name = "mswdo-carmen"
   database_id = "YOUR_DATABASE_ID"
   ```
3. Apply the schema:
   ```powershell
   npx.cmd wrangler d1 execute mswdo-carmen --file=schema.sql --remote
   ```
4. Redeploy through Cloudflare Pages. The admin dashboard will save content to `/api/content`; public pages load the same stored content.
