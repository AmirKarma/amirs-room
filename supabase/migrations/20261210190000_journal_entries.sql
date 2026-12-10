create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 180),
  body text not null default '' check (char_length(body) <= 24000),
  lang text not null default 'en' check (lang in ('fa', 'de', 'en')),
  kind text not null default 'entry' check (kind in ('poem', 'thought', 'entry')),
  written_date date not null default current_date,
  persian_date text not null default '' check (char_length(persian_date) <= 80),
  location text not null default '' check (char_length(location) <= 150),
  illustration_url text not null default '' check (char_length(illustration_url) <= 1000),
  illustration_alt text not null default '' check (char_length(illustration_alt) <= 300),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists journal_entries_chronological_idx
  on public.journal_entries (written_date asc, created_at asc);

create trigger journal_entries_updated
  before update on public.journal_entries
  for each row execute function app_private.touch_memory();

alter table public.journal_entries enable row level security;

revoke all on public.journal_entries from anon, authenticated;
grant select on public.journal_entries to anon, authenticated;
grant insert (
  id, title, body, lang, kind, written_date, persian_date,
  location, illustration_url, illustration_alt, published
), update (
  title, body, lang, kind, written_date, persian_date,
  location, illustration_url, illustration_alt, published
), delete on public.journal_entries to authenticated;

create policy journal_entries_read on public.journal_entries
  for select to anon, authenticated
  using (published or (select public.is_studio_owner()));

create policy journal_entries_create on public.journal_entries
  for insert to authenticated
  with check ((select public.is_studio_owner()));

create policy journal_entries_edit on public.journal_entries
  for update to authenticated
  using ((select public.is_studio_owner()))
  with check ((select public.is_studio_owner()));

create policy journal_entries_remove on public.journal_entries
  for delete to authenticated
  using ((select public.is_studio_owner()));
