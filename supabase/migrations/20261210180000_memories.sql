create schema if not exists app_private;
revoke all on schema app_private from public, anon, authenticated;
create table app_private.studio_owner (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null references auth.users(id) on delete cascade
);

create function public.is_studio_owner() returns boolean language sql stable security definer
set search_path = '' as $$
  select exists (select 1 from app_private.studio_owner where user_id = auth.uid());
$$;
revoke all on function public.is_studio_owner() from public;
grant execute on function public.is_studio_owner() to anon, authenticated;

create table public.memories (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 150),
  location text not null default '' check (char_length(location) <= 150),
  capture_date date not null,
  story text not null default '' check (char_length(story) <= 8000),
  alt_text text not null check (char_length(btrim(alt_text)) between 1 and 300),
  asset_revision uuid not null,
  asset_format text not null default 'webp' check (asset_format in ('webp','jpg')),
  width integer not null check (width between 1 and 2560),
  height integer not null check (height between 1 and 2560),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.memory_frames (
  slot smallint primary key check (slot between 0 and 5),
  memory_id uuid references public.memories(id) on delete restrict,
  fit text not null default 'cover' check (fit in ('cover','contain')),
  crop_x real not null default .5 check (crop_x between 0 and 1),
  crop_y real not null default .5 check (crop_y between 0 and 1),
  zoom real not null default 1 check (zoom between 1 and 3),
  unique (memory_id) deferrable initially deferred
);
insert into public.memory_frames(slot) select generate_series(0,5);

create function app_private.touch_memory() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;
create trigger memories_updated before update on public.memories for each row execute function app_private.touch_memory();

alter table public.memories enable row level security;
alter table public.memory_frames enable row level security;
revoke all on public.memories, public.memory_frames from anon, authenticated;
grant select on public.memories, public.memory_frames to anon, authenticated;
grant insert (id,title,location,capture_date,story,alt_text,asset_revision,asset_format,width,height,published),
  update (title,location,capture_date,story,alt_text,asset_revision,asset_format,width,height,published), delete on public.memories to authenticated;
grant update (memory_id,fit,crop_x,crop_y,zoom) on public.memory_frames to authenticated;
create policy memories_read on public.memories for select to anon, authenticated using (published or (select public.is_studio_owner()));
create policy memories_create on public.memories for insert to authenticated with check ((select public.is_studio_owner()));
create policy memories_edit on public.memories for update to authenticated using ((select public.is_studio_owner())) with check ((select public.is_studio_owner()));
create policy memories_remove on public.memories for delete to authenticated using ((select public.is_studio_owner()));
create policy frames_read on public.memory_frames for select to anon, authenticated using (
  (select public.is_studio_owner()) or memory_id is null or exists(select 1 from public.memories m where m.id = memory_frames.memory_id and m.published)
);
create policy frames_edit on public.memory_frames for update to authenticated using ((select public.is_studio_owner())) with check ((select public.is_studio_owner()));

create function public.save_memory_frames(frames jsonb) returns void language plpgsql security invoker set search_path = '' as $$
begin
  if not public.is_studio_owner() then raise insufficient_privilege using message = 'Studio access required'; end if;
  if jsonb_array_length(frames) <> 6 or (
    select count(distinct f.slot) from jsonb_to_recordset(frames) as f(slot smallint) where f.slot between 0 and 5
  ) <> 6 then raise exception 'Expected exactly one assignment for each of the six slots'; end if;
  perform slot from public.memory_frames order by slot for update;
  update public.memory_frames existing set
    memory_id = f.memory_id, fit = f.fit, crop_x = f.crop_x, crop_y = f.crop_y, zoom = f.zoom
  from jsonb_to_recordset(frames) as f(slot smallint, memory_id uuid, fit text, crop_x real, crop_y real, zoom real)
  where existing.slot = f.slot;
end;
$$;
revoke all on function public.save_memory_frames(jsonb) from public;
grant execute on function public.save_memory_frames(jsonb) to authenticated;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('memories', 'memories', false, 8388608, array['image/webp','image/jpeg']);

-- Object names contain a memory ID, an immutable revision and a constrained variant.
create function public.memory_asset_is_current(object_name text, only_published boolean) returns boolean language sql stable security invoker set search_path = '' as $$
  select exists (
    select 1 from public.memories m
    where split_part(object_name,'/',1) = m.id::text
      and split_part(object_name,'/',2) = m.asset_revision::text
      and split_part(object_name,'/',3) in ('thumb.webp','room.webp','detail.webp','thumb.jpg','room.jpg','detail.jpg')
      and array_length(string_to_array(object_name,'/'),1) = 3
      and (not only_published or m.published)
  );
$$;
revoke all on function public.memory_asset_is_current(text,boolean) from public;
grant execute on function public.memory_asset_is_current(text,boolean) to anon, authenticated;

create policy memories_object_read on storage.objects for select to anon, authenticated using (
  bucket_id = 'memories' and ((select public.is_studio_owner()) or public.memory_asset_is_current(name,true))
);
create policy memories_object_create on storage.objects for insert to authenticated with check (
  bucket_id = 'memories' and (select public.is_studio_owner())
  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/(thumb|room|detail)\.(webp|jpg)$'
);
create policy memories_object_delete on storage.objects for delete to authenticated using (
  bucket_id = 'memories' and (select public.is_studio_owner()) and not public.memory_asset_is_current(name,false)
);
