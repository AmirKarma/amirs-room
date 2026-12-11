begin;
create table public.room_gift_memories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 90),
  story text not null default '' check (char_length(story) <= 3500),
  message text not null default '' check (char_length(message) <= 460),
  supporter_name text not null default '' check (char_length(supporter_name) <= 70),
  supporter_permission boolean not null default false,
  received_on date,
  slot text not null default 'cabinet' check (slot in ('cabinet','sill','desk','rug','console','poster')),
  standard_model text check (standard_model in ('plant','mug','yarn','candle','vinyl','print','hare','lamp')),
  rotation smallint not null default 0 check (rotation between -180 and 180),
  scale real not null default 1 check (scale between .4 and 1.15),
  photo_path text,
  model_path text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (photo_path is null or photo_path ~ ('^' || id::text || '/[0-9a-f-]{36}/object\.jpg$')),
  check (model_path is null or model_path ~ ('^' || id::text || '/[0-9a-f-]{36}/object\.glb$'))
);
create unique index room_gift_one_memory_per_location on public.room_gift_memories(slot)
  where published and slot <> 'cabinet';
create trigger room_gift_memory_updated before update on public.room_gift_memories
  for each row execute function app_private.touch_memory();

create table public.room_gift_settings (
  singleton boolean primary key default true check (singleton),
  paypal_me text check (paypal_me ~ '^https://(www\.)?paypal\.me/[A-Za-z0-9]{1,60}/?$')
);
insert into public.room_gift_settings(singleton) values(true);

alter table public.room_gift_memories enable row level security;
alter table public.room_gift_settings enable row level security;
revoke all on public.room_gift_memories, public.room_gift_settings from anon, authenticated;
grant select,insert,update,delete on public.room_gift_memories to authenticated;
grant select,update(paypal_me) on public.room_gift_settings to authenticated;

create policy room_gift_memory_owner on public.room_gift_memories for all to authenticated
  using ((select public.is_studio_owner())) with check ((select public.is_studio_owner()));
create policy room_gift_settings_owner on public.room_gift_settings for all to authenticated
  using ((select public.is_studio_owner())) with check ((select public.is_studio_owner()));

create function public.room_gift_memories_public()
returns table(id uuid,name text,story text,message text,public_name text,received_on date,slot text,model text,rotation smallint,
  scale real,photo_path text,model_path text)
language sql stable security definer set search_path = '' as $$
  select g.id,g.name,g.story,g.message,case when g.supporter_permission then nullif(g.supporter_name,'') end,
    g.received_on,g.slot,g.standard_model,g.rotation,g.scale,g.photo_path,g.model_path
  from public.room_gift_memories g where g.published
  order by g.received_on desc nulls last,g.created_at desc,g.id;
$$;
create function public.room_gift_link_public()
returns text language sql stable security definer set search_path = '' as $$
  select paypal_me from public.room_gift_settings where singleton;
$$;
revoke all on function public.room_gift_memories_public(),public.room_gift_link_public() from public;
grant execute on function public.room_gift_memories_public(),public.room_gift_link_public() to anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('gift-memories','gift-memories',false,4194304,array['image/jpeg','model/gltf-binary']);

create function public.room_gift_memory_asset_readable(path text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.room_gift_memories where published and path in (photo_path,model_path));
$$;
revoke all on function public.room_gift_memory_asset_readable(text) from public;
grant execute on function public.room_gift_memory_asset_readable(text) to anon,authenticated;
create policy room_gift_memory_storage_read on storage.objects for select to anon,authenticated
  using (bucket_id = 'gift-memories' and ((select public.is_studio_owner()) or
    (storage.allow_only_operation('object.get_authenticated') and public.room_gift_memory_asset_readable(name))));
create policy room_gift_memory_storage_create on storage.objects for insert to authenticated
  with check (bucket_id = 'gift-memories' and (select public.is_studio_owner()) and
    name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/object\.(jpg|glb)$');
create policy room_gift_memory_storage_remove on storage.objects for delete to authenticated
  using (bucket_id = 'gift-memories' and (select public.is_studio_owner())
    and not exists(select 1 from public.room_gift_memories where name in(photo_path,model_path)));
commit;
