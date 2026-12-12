begin;

create table public.room_library_settings (
  singleton boolean primary key default true check (singleton),
  profile_url text not null default '' check (
    profile_url = '' or (length(profile_url) <= 300 and profile_url ~ '^https://www\.goodreads\.com/user/show/[1-9][0-9]{0,14}(-[A-Za-z0-9_-]+)?$')
  ),
  widget_enabled boolean not null default true,
  categories text[] not null default array['currently-reading', 'read', 'to-read', 'favorites']
    check (categories <@ array['currently-reading', 'read', 'to-read', 'favorites'] and array_position(categories, null) is null),
  favorites_shelf text not null default 'favorites' check (favorites_shelf ~ '^[a-z0-9-]{1,60}$'),
  visible boolean not null default false check (not visible or profile_url <> ''),
  updated_at timestamptz not null default now()
);
insert into public.room_library_settings(singleton) values(true);
create trigger room_library_updated before update on public.room_library_settings
  for each row execute function app_private.touch_memory();

alter table public.room_library_settings enable row level security;
revoke all on public.room_library_settings from anon, authenticated;
grant select, update(profile_url, widget_enabled, categories, favorites_shelf, visible) on public.room_library_settings to authenticated;
create policy room_library_owner on public.room_library_settings for all to authenticated
  using ((select public.is_studio_owner())) with check ((select public.is_studio_owner()));

create function public.room_library_public()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('profile_url', s.profile_url, 'widget_enabled', s.widget_enabled,
    'categories', s.categories, 'favorites_shelf', s.favorites_shelf, 'visible', true)
  from public.room_library_settings s where s.singleton and s.visible;
$$;
revoke all on function public.room_library_public() from public;
grant execute on function public.room_library_public() to anon, authenticated;

commit;
