create table if not exists public.guestbook_notes (
  id uuid primary key default gen_random_uuid(),
  author text not null check (char_length(btrim(author)) between 1 and 48),
  message text not null check (char_length(btrim(message)) between 1 and 220),
  created_at timestamptz not null default now()
);

create index if not exists guestbook_notes_created_idx
  on public.guestbook_notes (created_at desc, id desc);

alter table public.guestbook_notes enable row level security;

revoke all on public.guestbook_notes from anon, authenticated;
grant select, insert (author, message) on public.guestbook_notes to anon, authenticated;
grant delete on public.guestbook_notes to authenticated;
grant select, insert, delete on public.guestbook_notes to service_role;

create policy guestbook_notes_read on public.guestbook_notes
  for select to anon, authenticated
  using (true);

create policy guestbook_notes_create on public.guestbook_notes
  for insert to anon, authenticated
  with check (
    char_length(btrim(author)) between 1 and 48
    and char_length(btrim(message)) between 1 and 220
  );

create policy guestbook_notes_remove on public.guestbook_notes
  for delete to authenticated
  using ((select public.is_studio_owner()));
