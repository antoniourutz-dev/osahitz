create table osahitz.recovery (
 player uuid primary key references osahitz.players(id) on delete cascade,
 ticket uuid not null unique default gen_random_uuid(),
 requested timestamptz not null default now(),
 digest text, until_at timestamptz,
 check ((digest is null)=(until_at is null))
);
alter table osahitz.recovery enable row level security;
revoke all on osahitz.recovery from public,anon,authenticated;
do $migration$
declare src text:=pg_get_functiondef('osahitz.handle(text,text,text,jsonb)'::regprocedure);
begin
 if array_length(string_to_array(src,$old$ select * into member from osahitz.players where owner=uid;$old$),1)<>2 then raise exception 'Unexpected handler';end if;
 src:=replace(src,$old$ select * into member from osahitz.players where owner=uid;$old$,$new$ if action='recover' then
   delete from osahitz.attempts where since<now()-interval '10 minutes';
   insert into osahitz.attempts as a values(uid,now(),1)
   on conflict(owner) do update set count=case when a.since<now()-interval '10 minutes' then 1 else a.count+1 end,
     since=case when a.since<now()-interval '10 minutes' then now() else a.since end returning count into tries;
   if tries>12 then return '{"error":"rate"}';end if;
   select p.* into member from osahitz.players p join osahitz.centres c on c.id=p.centre
     where c.active and c.invitation=sha256(convert_to(payload->>'code','UTF8'))
       and lower(normalize(p.alias,NFKC))=lower(normalize(payload->>'alias',NFKC))
       and not p.can_edit and p.passkey is not null for update of p;
   if found then
     insert into osahitz.recovery as r(player) values(member.id)
       on conflict(player) do update set requested=now(),ticket=gen_random_uuid(),digest=null,until_at=null
       where coalesce(r.until_at,r.requested+interval '7 days')<=now();
   end if;
   return '{"saved":true}';
 end if;
 select * into member from osahitz.players where owner=uid;$new$);
 if array_length(string_to_array(src,$old$ if action='join' then$old$),1)<>2 then raise exception 'Unexpected handler';end if;
 src:=replace(src,$old$ if action='join' then$old$,$new$ if action in ('requests','issue','dismiss','change') then
   if member.id is null or member.passkey is null then return '{"error":"session"}';end if;
   select p.* into member from osahitz.players p where p.id=member.id and
     (p.owner=uid or exists(select from osahitz.devices d where d.player=p.id and d.verified and d.token=uid and d.expires>now()))
     and exists(select from osahitz.centres c where c.id=p.centre and c.active) for update;
   if not found then return '{"error":"session"}';end if;
   if action='change' then
     insert into osahitz.attempts as a values(encode(sha256(convert_to('change:'||member.id,'UTF8')),'hex'),now(),1)
     on conflict(owner) do update set count=case when a.since<now()-interval '10 minutes' then 1 else a.count+1 end,
       since=case when a.since<now()-interval '10 minutes' then now() else a.since end returning count into tries;
     if tries>8 then return '{"error":"rate"}';end if;
     if member.alias is distinct from payload->>'alias' or coalesce(payload->>'proof','') !~ '^s2:[a-f0-9]{64}$'
        or (member.passkey is distinct from payload->>'currentProof' and member.passkey is distinct from payload->>'oldLegacy')
       then return '{"error":"credentials"}';end if;
     if member.passkey=payload->>'proof' then return '{"error":"same"}';end if;
     update osahitz.players set passkey=payload->>'proof',owner=uid,activation_digest=null,activation_until=null where id=member.id;
     delete from osahitz.devices where player=member.id;
     delete from osahitz.recovery where player=member.id;
     return '{"saved":true}';
   end if;
   if not member.can_edit then return '{"error":"denied"}';end if;
   delete from osahitz.recovery where coalesce(until_at,requested+interval '7 days')<=now();
   if action='requests' then
     return jsonb_build_object('centres',(select jsonb_agg(name order by name) from osahitz.centres where active),
       'players',(select coalesce(jsonb_agg(jsonb_build_object('alias',p.alias,'centre',c.name,
         'ticket',r.ticket,'requested',r.requested,'expires',r.until_at) order by r.requested nulls last,c.name,p.alias),'[]')
        from osahitz.players p join osahitz.centres c on c.id=p.centre left join osahitz.recovery r on r.player=p.id
        where c.active and not p.can_edit));
   elsif action='dismiss' then
     delete from osahitz.recovery where ticket::text=payload->>'ticket';
   else
     if coalesce(payload->>'digest','') !~ '^[a-f0-9]{64}$' then return '{"error":"invalid"}';end if;
     update osahitz.recovery r set digest=payload->>'digest',until_at=now()+interval '24 hours',ticket=gen_random_uuid()
       from osahitz.players p join osahitz.centres c on p.centre=c.id
       where c.active and r.player=p.id and not p.can_edit and p.passkey is not null
         and r.ticket::text=payload->>'ticket' and r.digest is null;
   end if;
   if not found then return '{"error":"stale"}';end if;
   return '{"saved":true}';
 end if;
 if action='join' then$new$);
 if array_length(string_to_array(src,$old$=lower(nickname);$old$),1)<>2 then raise exception 'Unexpected handler';end if;
 src:=replace(src,$old$=lower(nickname);$old$,$new$=lower(nickname) for update;$new$);
 if array_length(string_to_array(src,$old$     if member.passkey is null then$old$),1)<>2 then raise exception 'Unexpected handler';end if;
 src:=replace(src,$old$     if member.passkey is null then$old$,$new$     if member.passkey is not null and payload->>'activationDigest' is not null and not member.can_edit
       and exists(select from osahitz.recovery r where r.player=member.id and r.digest=payload->>'activationDigest' and r.until_at>clock_timestamp()) then
       if not exists(select from osahitz.centres where id=member.centre and active) then return '{"error":"disabled"}';end if;
       if payload->'finishActivation' is distinct from 'true'::jsonb then return '{"error":"changeRequired"}';end if;
       if coalesce(payload->>'proof','') !~ '^s2:[a-f0-9]{64}$' then return '{"error":"password"}';end if;
       if member.passkey=payload->>'proof' then return '{"error":"same"}';end if;
       delete from osahitz.recovery r where r.player=member.id and r.digest=payload->>'activationDigest' and r.until_at>clock_timestamp();
       if not found then return '{"error":"credentials"}';end if;
       update osahitz.players p set passkey=payload->>'proof',owner=uid,activation_digest=null,activation_until=null
         where p.id=member.id returning p.* into member;
       delete from osahitz.devices where player=member.id;
     elsif member.passkey is null then$new$);
 execute src;
end $migration$;