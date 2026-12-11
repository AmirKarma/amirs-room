begin;

create function app_private.room_desktop_valid_apps(apps jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(apps) <> 'object' then false else
    not exists (
      select 1 from jsonb_each(apps) as app(id, value)
      where id not in ('linkedin', 'instagram', 'telegram', 'whatsapp')
        or jsonb_typeof(value) <> 'object'
        or jsonb_typeof(value -> 'visible') is distinct from 'boolean'
        or jsonb_typeof(value -> 'description') is distinct from 'string'
        or char_length(value ->> 'description') > 45
        or jsonb_typeof(value -> 'url') is distinct from 'string'
        or not (
          value ->> 'url' = ''
          or case id
            when 'linkedin' then value ->> 'url' ~* '^https://www\.linkedin\.com/in/[a-z0-9][a-z0-9%-]{0,99}$'
            when 'instagram' then value ->> 'url' ~* '^https://www\.instagram\.com/[a-z0-9_.]{1,30}$'
            when 'telegram' then value ->> 'url' ~* '^https://t\.me/[a-z][a-z0-9_]{4,31}$'
            when 'whatsapp' then value ->> 'url' ~* '^https://wa\.me/([1-9][0-9]{6,14}|message/[a-z0-9]{4,40})$'
            else false end
        )
    ) end;
$$;

create table public.room_desktop_settings (
  singleton boolean primary key default true check (singleton),
  heading text not null default 'Beyond this room.' check (char_length(btrim(heading)) between 1 and 32),
  subtitle text not null default 'Let''s stay connected.' check (char_length(btrim(subtitle)) between 1 and 60),
  apps jsonb not null default '{}' check (app_private.room_desktop_valid_apps(apps)),
  updated_at timestamptz not null default now()
);
insert into public.room_desktop_settings(singleton) values(true);
create trigger room_desktop_updated before update on public.room_desktop_settings
  for each row execute function app_private.touch_memory();

alter table public.room_desktop_settings enable row level security;
revoke all on public.room_desktop_settings from anon, authenticated;
grant select, update(heading, subtitle, apps) on public.room_desktop_settings to authenticated;
create policy room_desktop_owner on public.room_desktop_settings for all to authenticated
  using ((select public.is_studio_owner())) with check ((select public.is_studio_owner()));

create function public.room_desktop_public()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('heading', s.heading, 'subtitle', s.subtitle, 'apps', coalesce((
    select jsonb_object_agg(app.id, jsonb_build_object('url', app.value -> 'url',
      'description', app.value -> 'description', 'visible', true))
    from jsonb_each(s.apps) as app(id, value)
    where app.value -> 'visible' = 'true'::jsonb and nullif(app.value ->> 'url', '') is not null
  ), '{}'::jsonb)) from public.room_desktop_settings s where s.singleton;
$$;
revoke all on function public.room_desktop_public() from public;
grant execute on function public.room_desktop_public() to anon, authenticated;

commit;
