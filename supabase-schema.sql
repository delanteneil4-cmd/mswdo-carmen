create table if not exists public.site_content (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.site_content (id, data)
values ('main', '{}'::jsonb)
on conflict (id) do nothing;

alter table public.site_content enable row level security;

create policy "Public can read site content"
on public.site_content for select
using (true);

create policy "Authenticated users can save site content"
on public.site_content for insert to authenticated
with check (true);

create policy "Authenticated users can update site content"
on public.site_content for update to authenticated
using (true) with check (true);
