begin;

create or replace function app_private.room_desktop_valid_apps(apps jsonb)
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
            when 'whatsapp' then value ->> 'url' ~* '^https://wa\.me/([1-9][0-9]{6,14}|message/[a-z0-9]{4,40}|(?=[a-z0-9_.]*[a-z])[a-z0-9_.]{3,35})$'
            else false end
        )
    ) end;
$$;

commit;
