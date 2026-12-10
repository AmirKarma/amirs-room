-- Check the read policy on every anonymous request, even after an image has been unpublished.
drop policy memories_object_read on storage.objects;
create policy memories_object_read on storage.objects for select to anon, authenticated using (
  bucket_id = 'memories' and ((select public.is_studio_owner()) or (
    storage.allow_only_operation('object.get_authenticated') and public.memory_asset_is_current(name,true)
  ))
);

create function app_private.verify_memory_revision() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  prefix text := new.id::text || '/' || new.asset_revision::text || '/';
  variants integer;
begin
  if tg_op = 'UPDATE' then
    if old.asset_revision = new.asset_revision and old.asset_format = new.asset_format then return new; end if;
  end if;
  select count(*) into variants from storage.objects where bucket_id = 'memories' and name in (
    prefix || 'thumb.' || new.asset_format,
    prefix || 'room.' || new.asset_format,
    prefix || 'detail.' || new.asset_format
  );
  if variants <> 3 then raise check_violation using message = 'A photo revision needs all three image sizes'; end if;
  return new;
end;
$$;
create trigger memories_complete_assets before insert or update of asset_revision, asset_format
on public.memories for each row execute function app_private.verify_memory_revision();
