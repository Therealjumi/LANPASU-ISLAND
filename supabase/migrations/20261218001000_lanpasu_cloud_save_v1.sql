
create schema if not exists lanpasu_private;
revoke all on schema lanpasu_private from public, anon, authenticated;
grant usage on schema lanpasu_private to authenticated;

create table public.lanpasu_save_heads (
  user_id uuid primary key,
  revision bigint not null check (revision > 0),
  payload jsonb not null,
  saved_at timestamptz not null default now()
);
create table public.lanpasu_save_versions (
  user_id uuid not null,
  revision bigint not null check (revision > 0),
  payload jsonb not null,
  saved_at timestamptz not null default now(),
  primary key(user_id,revision)
);
create index lanpasu_save_versions_owner_date_idx on public.lanpasu_save_versions(user_id,saved_at desc);
alter table public.lanpasu_save_heads enable row level security;
alter table public.lanpasu_save_versions enable row level security;
revoke all on public.lanpasu_save_heads, public.lanpasu_save_versions from public, anon, authenticated;
grant select on public.lanpasu_save_heads, public.lanpasu_save_versions to authenticated;
create policy "Players read only their own latest save" on public.lanpasu_save_heads for select to authenticated using ((select auth.uid())=user_id);
create policy "Players read only their own recovery revisions" on public.lanpasu_save_versions for select to authenticated using ((select auth.uid())=user_id);

create table lanpasu_private.starting_libraries (
  owner_email text primary key,
  payload jsonb not null,
  inserted_at timestamptz not null default now()
);
alter table lanpasu_private.starting_libraries enable row level security;
revoke all on lanpasu_private.starting_libraries from public,anon,authenticated;

create function lanpasu_private.claim_starting_library() returns jsonb
language sql stable security definer set search_path = '' as $$
 select s.payload from lanpasu_private.starting_libraries s
 join auth.users u on lower(u.email)=s.owner_email
 where u.id=(select auth.uid()) and u.email_confirmed_at is not null
$$;
revoke all on function lanpasu_private.claim_starting_library() from public,anon,authenticated;
grant execute on function lanpasu_private.claim_starting_library() to authenticated;
create function public.lanpasu_starting_library() returns jsonb
language sql stable security invoker set search_path = '' as $$
 select lanpasu_private.claim_starting_library()
$$;
revoke all on function public.lanpasu_starting_library() from public,anon,authenticated;
grant execute on function public.lanpasu_starting_library() to authenticated;

create function lanpasu_private.write_save(p_expected bigint, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 u uuid := auth.uid();
 old public.lanpasu_save_heads%rowtype;
 next_rev bigint;
 t timestamptz := clock_timestamp();
 lk text;
 lib jsonb;
 previous_lib jsonb;
 prev_world jsonb;
 new_world jsonb;
 prev_coin jsonb;
 new_coin jsonb;
begin
 if u is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_expected is null or p_expected < 0 or p_payload is null
 or p_payload->>'schema' is distinct from 'LANPASU_SAVE_VAULT_V1'
 or jsonb_typeof(p_payload->'local') is distinct from 'object'
 or jsonb_typeof(p_payload->'db') is distinct from 'object'
 or not (p_payload->'db' ? 'world' and p_payload->'db' ? 'economy')
 or octet_length(p_payload::text)>6000000 then
   raise exception 'Invalid or oversized LANPASU snapshot';
 end if;
 for lk in select jsonb_object_keys(p_payload->'local') loop
    if lk !~ '^LANPASU_[A-Za-z0-9_]{1,160}$' or jsonb_typeof(p_payload->'local'->lk) <> 'string' then raise exception 'Invalid save key'; end if;
 end loop;
 lib := (p_payload->'local'->>'LANPASU_G_CHARACTER_LIBRARY_V1')::jsonb;
 if lib is not null and jsonb_typeof(lib->'characters') is distinct from 'array' then raise exception 'Invalid character library'; end if;
 if coalesce(jsonb_array_length(lib->'characters'),0)=0 and not (p_payload->'local' ? 'LANPASU_G21_V010_RESIDENT_ROSTER')
 and not (p_payload->'local' ? 'LANPASU_G3_PLAYER_OWNERSHIP_V1')
 and not (p_payload->'local' ? 'LANPASU_F_ALLPARTS_PROFILE')
 and not (p_payload->'local' ? 'LANPASU_F_PROFILE')
 and nullif(p_payload->'db'->'world','null'::jsonb) is null
 and nullif(p_payload->'db'->'economy','null'::jsonb) is null
 and not (p_payload->'local' ? 'LANPASU_H11_SHARED_WORLD_V1') then raise exception 'Empty snapshot rejected'; end if;

 perform pg_advisory_xact_lock(hashtextextended(u::text,0));
 select * into old from public.lanpasu_save_heads where user_id=u;
 if old.user_id is not null and old.payload->'local'=p_payload->'local' and old.payload->'db'=p_payload->'db' then
  return jsonb_build_object('revision',old.revision,'saved_at',old.saved_at,'unchanged',true);
 end if;
 if coalesce(old.revision,0)<>p_expected then raise exception 'SAVE_CONFLICT: a newer cloud revision exists' using errcode='40001'; end if;
 if old.user_id is not null then
   -- Refuse incomplete captures that would erase previously saved records.
   foreach lk in array array['LANPASU_G_CHARACTER_LIBRARY_V1','LANPASU_G21_V010_RESIDENT_ROSTER','LANPASU_G3_PLAYER_OWNERSHIP_V1','LANPASU_H11_SHARED_WORLD_V1'] loop
     if old.payload->'local' ? lk and not (p_payload->'local' ? lk) then raise exception 'SAVE_PROTECTED: missing essential record %',lk; end if;
   end loop;
   previous_lib := (old.payload->'local'->>'LANPASU_G_CHARACTER_LIBRARY_V1')::jsonb;
   if coalesce(jsonb_array_length(previous_lib->'characters'),0)>0 and coalesce(jsonb_array_length(lib->'characters'),0)=0 then raise exception 'SAVE_PROTECTED: would empty character library'; end if;
   if nullif(old.payload->'db'->'world','null'::jsonb) is not null and nullif(p_payload->'db'->'world','null'::jsonb) is null then raise exception 'SAVE_PROTECTED: missing world database'; end if;
   if nullif(old.payload->'db'->'economy','null'::jsonb) is not null and nullif(p_payload->'db'->'economy','null'::jsonb) is null then raise exception 'SAVE_PROTECTED: missing economy database'; end if;
   prev_world := coalesce((old.payload->'db'->>'world')::jsonb,(old.payload->'local'->>'LANPASU_H11_SHARED_WORLD_V1')::jsonb);
   new_world := coalesce((p_payload->'db'->>'world')::jsonb,(p_payload->'local'->>'LANPASU_H11_SHARED_WORLD_V1')::jsonb);
   if coalesce((prev_world->>'elapsedMinutes')::numeric,0)>coalesce((new_world->>'elapsedMinutes')::numeric,0) then raise exception 'SAVE_PROTECTED: older world clock'; end if;
   prev_coin := nullif(old.payload->'db'->'economy','null'::jsonb);
   new_coin := nullif(p_payload->'db'->'economy','null'::jsonb);
   if coalesce((prev_coin->>'revision')::bigint,0)>coalesce((new_coin->>'revision')::bigint,0) then raise exception 'SAVE_PROTECTED: older ledger'; end if;
 end if;
 next_rev:=coalesce(old.revision,0)+1;
 insert into public.lanpasu_save_versions(user_id,revision,payload,saved_at) values(u,next_rev,p_payload,t);
 insert into public.lanpasu_save_heads(user_id,revision,payload,saved_at) values(u,next_rev,p_payload,t)
 on conflict(user_id) do update set revision=excluded.revision,payload=excluded.payload,saved_at=excluded.saved_at;
 -- Keep 12 newest versions plus the newest per UTC day from the last 14 days.
 delete from public.lanpasu_save_versions v where v.user_id=u and v.revision not in
 (select a.revision from public.lanpasu_save_versions a where a.user_id=u order by a.revision desc limit 12)
 and v.revision not in (select max(b.revision) from public.lanpasu_save_versions b where b.user_id=u and b.saved_at>=t-interval '14 days' group by (b.saved_at at time zone 'UTC')::date);
 return jsonb_build_object('revision',next_rev,'saved_at',t,'unchanged',false);
end $$;
revoke all on function lanpasu_private.write_save(bigint,jsonb) from public,anon,authenticated;
grant execute on function lanpasu_private.write_save(bigint,jsonb) to authenticated;
create function public.lanpasu_write_save(p_expected bigint,p_payload jsonb) returns jsonb 
language sql security invoker set search_path = '' as $$ select lanpasu_private.write_save(p_expected,p_payload) $$;
revoke all on function public.lanpasu_write_save(bigint,jsonb) from public,anon,authenticated;
grant execute on function public.lanpasu_write_save(bigint,jsonb) to authenticated;
