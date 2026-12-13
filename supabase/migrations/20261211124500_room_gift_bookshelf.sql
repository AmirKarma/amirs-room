begin;
alter table public.room_gift_memories drop constraint room_gift_memories_slot_check;
alter table public.room_gift_memories add constraint room_gift_memories_slot_check
  check (slot in ('cabinet','sill','desk','rug','console','poster','bookshelf'));
commit;
