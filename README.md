# MSWDO Carmen, Cebu Public System

A responsive public website and demo administrator dashboard for the Municipality of Carmen, Cebu Social Welfare and Development Office.

## Features

- Public Homepage, Services, Announcements, and About pages
- Admin-only login and content dashboard
- Create and delete services and announcements
- Edit homepage and about content
- Sector-based application modal before opening the external Carmencebu MSWDO portal
- Mobile-responsive navigation and accessible modal controls

## Admin access

There are no built-in administrator credentials. Admins sign in with their Supabase Auth email and password. Only Auth users added to the `public.admin_users` allowlist can manage site content.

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

## Cloudflare Workers deployment

1. Push this project to GitHub or GitLab.
2. In Cloudflare, create a **Workers Builds** project and connect the repository.
3. Set the build command to `npm run build` and the deploy command to `npx wrangler deploy`.
4. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as build environment variables so Vite can include them in the generated client.

The repository's `wrangler.toml` sets `assets.directory` to `./dist`, so Wrangler uploads the generated static files with `wrangler deploy`. The app uses hash-based navigation and does not need a catch-all `_redirects` rule.

## Data and access

Public pages read content from Supabase. Admin publishing requires a valid Supabase Auth session and an entry in `public.admin_users`; browser storage is only a local cache and does not grant publishing access. Never put a Supabase service-role key in the frontend or in a `VITE_` variable.

## Supabase setup

1. Create a Supabase project and run `supabase-schema.sql` in its SQL Editor.
2. In **Authentication → Users**, create the administrator using the email and password they will use to sign in.
3. Add that user's Auth ID to the admin allowlist. Replace the email in this query with the administrator's email, then run it in the SQL Editor:
   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'mswdo.carmencebu5@gmail.com'
   on conflict (user_id) do nothing;
   ```
4. In **Authentication → URL Configuration**, set the production Site URL and allow the local Vite URL and deployed site URL as redirect URLs for password recovery.
5. For local development, create `.env.local` from `.env.example` with the project URL and public anon/publishable key from **Project Settings → API**:
   ```text
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
   ```
   `.env.local` is ignored by Git. Production builds use the public project values in `.env.production`; only use the anon/publishable key, never a service-role key.
6. Restart the local dev server. For another Supabase project, update `.env.production` or set the two public project variables in the Cloudflare build environment, then redeploy.

The app stores Homepage, Services, Announcements, and About content in `public.site_content`. The `public.admin_users` table restricts publishing to explicitly approved Auth users.
