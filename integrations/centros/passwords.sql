-- Apply after access.sql. Only authenticated devices can resume after this transition.
alter table osahitz.devices add column if not exists verified boolean not null default false;
do $migration$
declare
  source text := pg_get_functiondef('osahitz.handle(text,text,text,jsonb)'::regprocedure);
  previous text := $old$ select * into member from osahitz.players where owner=uid;
 if member.id is null then
   select p.* into member from osahitz.players p join osahitz.devices d on d.player=p.id where d.token=uid and d.expires>now();
 end if;
 if action in ('join','enter') and member.id is null then
   delete from osahitz.attempts where since<now()-interval '10 minutes';
   insert into osahitz.attempts as a values(coalesce(payload->>'guard',uid),now(),1)
   on conflict(owner) do update set count=case when a.since<now()-interval '10 minutes' then 1 else a.count+1 end,
     since=case when a.since<now()-interval '10 minutes' then now() else a.since end returning count into tries;
   if tries>60 then return '{"error":"rate"}';end if;
   nickname:=regexp_replace(btrim(normalize(payload->>'alias',NFKC)), ' +',' ','g');
   code:=upper(regexp_replace(payload->>'code','[- ]','','g'));
   if coalesce(nickname,'') !~ '^[[:alnum:]][[:alnum:] _-]{1,19}$' then return '{"error":"alias"}';end if;
   if coalesce(code,'') !~ '^[A-Z]{3}[0-9]{3}$' then return '{"error":"code"}';end if;
   select id into centre_id from osahitz.centres where active and invitation=sha256(convert_to(code,'UTF8'));
   if centre_id is null then return '{"error":"code"}';end if;
   select * into member from osahitz.players p where lower(normalize(p.alias,NFKC))=lower(nickname);
   if member.id is null then
     if action='enter' and payload->'confirm' is distinct from 'true'::jsonb then return '{"error":"new"}';end if;
     insert into osahitz.players(centre,owner,alias) values(centre_id,uid,nickname)
       on conflict do nothing returning * into member;
     if member.id is null then return '{"error":"taken"}';end if;
   else
     if action='join' or member.centre<>centre_id or payload->'confirm'='true'::jsonb then return '{"error":"taken"}';end if;
     if member.can_edit then
       if member.passkey is null then return '{"error":"setup"}';end if;
       if payload->>'proof' is null then return '{"error":"admin"}';end if;
       if member.passkey is distinct from payload->>'proof' then return '{"error":"credentials"}';end if;
     end if;
     delete from osahitz.devices where expires<=now();
     insert into osahitz.devices(token,player) values(uid,member.id);
   end if;
 end if;
 if member.id is null then return null;end if;
 if not exists(select from osahitz.centres where id=member.centre and active) then return '{"error":"disabled"}';end if;
 if action='password' then
   if not member.can_edit or member.owner<>uid or member.passkey is not null or member.alias is distinct from payload->>'alias' or coalesce(payload->>'proof','') !~ '^[a-f0-9]{64}$' then return '{"error":"credentials"}';end if;
   update osahitz.players set passkey=payload->>'proof' where id=member.id and passkey is null;
   if not found then return '{"error":"credentials"}';end if;
   return '{"saved":true}';
 end if;
 if action='logout' then
   if member.can_edit and member.passkey is null then return '{"error":"password"}';end if;
   delete from osahitz.devices where token=uid;
   update osahitz.players set owner=gen_random_uuid()::text where id=member.id and owner=uid;
   return '{"saved":true}';
 end if;
$old$;
  replacement text := $new$ select * into member from osahitz.players where owner=uid;
 if member.id is null then
   select p.* into member from osahitz.players p join osahitz.devices d on d.player=p.id where d.token=uid and d.expires>now() and d.verified;
 end if;
 if action='join' then return '{"error":"upgrade"}';end if;
 if action='enter' and member.id is null then
   delete from osahitz.attempts where since<now()-interval '10 minutes';
   insert into osahitz.attempts as a values(coalesce(payload->>'guard',uid),now(),1)
   on conflict(owner) do update set count=case when a.since<now()-interval '10 minutes' then 1 else a.count+1 end,
     since=case when a.since<now()-interval '10 minutes' then now() else a.since end returning count into tries;
   if tries>60 then return '{"error":"rate"}';end if;
   nickname:=regexp_replace(btrim(normalize(payload->>'alias',NFKC)), ' +',' ','g');
   code:=upper(regexp_replace(payload->>'code','[- ]','','g'));
   if coalesce(nickname,'') !~ '^[[:alnum:]][[:alnum:] _-]{1,19}$' then return '{"error":"alias"}';end if;
   -- Registration needs a valid invitation. Sign-in requires only alias and password.
   if code is not null or payload->'confirm'='true'::jsonb then
     if coalesce(code,'') !~ '^[A-Z]{3}[0-9]{3}$' then return '{"error":"code"}';end if;
     select id into centre_id from osahitz.centres where active and invitation=sha256(convert_to(code,'UTF8'));
     if centre_id is null then return '{"error":"code"}';end if;
   end if;
   select * into member from osahitz.players p where lower(normalize(p.alias,NFKC))=lower(nickname);
   if member.id is null then
     if centre_id is null then return '{"error":"credentials"}';end if;
     if payload->'confirm' is distinct from 'true'::jsonb then return '{"error":"new"}';end if;
     if coalesce(payload->>'proof','') !~ '^s2:[a-f0-9]{64}$' then return '{"error":"password"}';end if;
     insert into osahitz.players(centre,owner,alias,passkey) values(centre_id,uid,nickname,payload->>'proof')
       on conflict do nothing returning * into member;
     if member.id is null then return '{"error":"taken"}';end if;
   else
     if centre_id is not null or payload->'confirm'='true'::jsonb then return '{"error":"taken"}';end if;
     if payload->>'proof' is null then return '{"error":"credentials"}';end if;
     if member.passkey is null then return '{"error":"setup"}';end if;
     if payload->>'proof' !~ '^s2:[a-f0-9]{64}$' then return '{"error":"upgrade"}';end if;
     if member.passkey ~ '^[a-f0-9]{64}$' and member.passkey=payload->>'legacyProof' then
       update osahitz.players set passkey=payload->>'proof' where id=member.id and passkey=member.passkey;
     elsif member.passkey is distinct from payload->>'proof' then return '{"error":"credentials"}';end if;
     delete from osahitz.devices where expires<=now();
     insert into osahitz.devices(token,player,verified) values(uid,member.id,true);
   end if;
 end if;
 if member.id is null then return null;end if;
 if not exists(select from osahitz.centres where id=member.centre and active) then return '{"error":"disabled"}';end if;
 if action='password' then
   if member.owner<>uid or member.passkey is not null or member.alias is distinct from payload->>'alias' or coalesce(payload->>'proof','') !~ '^s2:[a-f0-9]{64}$' then return '{"error":"credentials"}';end if;
   update osahitz.players set passkey=payload->>'proof' where id=member.id and passkey is null;
   if not found then return '{"error":"credentials"}';end if;
   return '{"saved":true}';
 end if;
 if member.passkey is null then
   if action='me' then return jsonb_build_object('alias',member.alias,'hasPassword',false,'canEdit',false,
     'centre',(select name from osahitz.centres where id=member.centre));end if;
   return '{"error":"setup"}';
 end if;
 if action='logout' then
   delete from osahitz.devices where token=uid;
   update osahitz.players set owner=gen_random_uuid()::text where id=member.id and owner=uid;
   return '{"saved":true}';
 end if;
$new$;
begin
  if strpos(source,replacement)>0 then return;end if;
  if strpos(source,previous)=0 then raise exception 'Unexpected Osahitz account function version';end if;
  source:=replace(source,previous,replacement);
  source:=replace(source,'member.legacy_import and member.owner=uid and member.passkey is null','member.legacy_import and member.owner=uid');
  source:=replace(source,'set learning=learning||','set legacy_import=case when owner=uid then false else legacy_import end, learning=learning||');
  execute source;
end $migration$;
