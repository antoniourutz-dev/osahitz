-- After devices.sql. Only the original session can import pre-migration progress.
alter table osahitz.players add column if not exists legacy_import boolean not null default true;
alter table osahitz.players alter column legacy_import set default false;
create or replace function osahitz.handle(secret text, actor text, action text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 saved osahitz.rounds; nextdata jsonb; stage int; delta int;
 uid text:=actor; today date:=(now() at time zone 'Europe/Madrid')::date;
 member osahitz.players; centre_id uuid; nickname text; code text; tries int;
 edition osahitz.days; score int; since_day date; response jsonb;
begin
 if secret is null or not exists(select from osahitz.gateway where id and digest=sha256(convert_to(secret,'UTF8'))) then
   raise exception 'denied' using errcode='42501';
 end if;
 -- Only the trusted backend may call these operations, never the client action allowlist.
 if action='assets' then
   return jsonb_build_object('private',(select enforce from osahitz.deployment where id),'images',osahitz.artwork());
 end if;
 if action in ('daily','submit','riddles','publish') and (select enforce from osahitz.deployment where id) then
   return '{"error":"upgrade"}';
 end if;
 if action='status' then
   return jsonb_build_object('date',today,'centres',(select count(*) from osahitz.centres where active and invitation is not null),
     'ready',exists(select from osahitz.days where day=today));
 end if;
 if action='prepare' then
   response:=jsonb_build_object('date',today,'centres',(select count(*) from osahitz.centres where active and invitation is not null),
     'ready',exists(select from osahitz.days where day=today and solution->>'version'='2'));
   if (response->>'ready')::boolean then return response; end if;
   return response||jsonb_build_object('images',osahitz.artwork(),'recent',(
     select coalesce(jsonb_agg(jsonb_build_object('words',jsonb_path_query_array(game,'$.crossword.entries[*].word'),
       'rebus',game#>>'{rebus,id}') order by day desc),'[]') from osahitz.days where day between today-60 and today));
 end if;
 if action='publish2' then
   if payload->>'date' is distinct from today::text or payload->>'version' is distinct from '2'
     or payload#>>'{game,id}' is distinct from payload->>'challenge'
     or jsonb_array_length(payload->'pairs') is distinct from 3 or (select count(*) from jsonb_object_keys(payload->'grid'))<>2
     or not coalesce((payload->'allowed') ? (payload->>'word'),false)
     or not coalesce((payload->'rebus') ? (payload#>>'{game,rebus,answer}'),false)
     or payload#>>'{game,soup,size}' is distinct from '6'
     or (select count(*) from jsonb_each(payload->'paths') where jsonb_array_length(value)>0)<>3
     then raise exception 'Invalid edition';end if;
   -- Keep the previous edition for already-open tabs, with one result per player/day across both versions.
   insert into osahitz.days as d(day,challenge,solution,game) values(today,payload->>'challenge',payload-'game',payload->'game')
   on conflict(day) do update set legacy=jsonb_build_object('solution',d.solution,'game',d.game),
     challenge=excluded.challenge,solution=excluded.solution,game=excluded.game
     where d.solution->>'version' is distinct from '2';
   return jsonb_build_object('date',today,'ready',true);
 end if;
 if action='publish' then
   if payload->>'date' is distinct from today::text or payload->'game'->>'id' is distinct from payload->>'challenge'
     or jsonb_array_length(payload->'pairs') is distinct from 3 or (select count(*) from jsonb_object_keys(payload->'grid'))<>2
     or not coalesce((payload->'allowed') ? (payload->>'word'),false)
     or not coalesce((payload->'options') ? (payload->>'answer'),false) then raise exception 'Invalid edition';end if;
   insert into osahitz.days values(today,payload->>'challenge',payload-'game',payload->'game') on conflict do nothing;
   return jsonb_build_object('date',today,'ready',true);
 end if;
 if uid is null or uid !~ '^[a-f0-9]{64}$' or octet_length(payload::text)>(case when action='sync' then 1500000 else 16384 end) then raise exception 'session_required';end if;
 select * into member from osahitz.players where owner=uid;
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
 if action='profile' then
   return jsonb_build_object('alias',member.alias,'legacy',member.legacy_import and member.owner=uid and member.passkey is null,'data',member.learning,'history',
    (select coalesce(jsonb_object_agg(r.day::text, r.progress||jsonb_build_object('date',r.day,'challengeId',d.challenge,'version',2,'reviewing',false)),'{}')
     from osahitz.rounds r join osahitz.days d on d.day=r.day where r.player=member.id and r.day>=today-365));
 end if;
 if action='sync' then
   if member.alias is distinct from payload->>'alias' or jsonb_typeof(payload->'data') is distinct from 'object' then return '{"error":"session"}';end if;
   update osahitz.players set learning=learning||(payload->'data') where id=member.id and octet_length((learning||(payload->'data'))::text)<=1500000;
   return jsonb_build_object('saved',found);
 end if;
 if action in ('vault','checkpoint','deck','receipt') then
   select points into score from osahitz.results where day=today and player=member.id;
   if action='receipt' then
     if score is null then return '{"error":"edition"}';end if;
     return jsonb_build_object('score',score);
   end if;
   select * into edition from osahitz.days where day=today and solution->>'version'='2';
   if not found then return '{"error":"prepare"}';end if;
   if action='deck' then
     return jsonb_build_object('daily',edition.game#>'{rebus,id}','images',osahitz.artwork());
   end if;
   if action='vault' then
      select * into saved from osahitz.rounds where player=member.id and day=today;
      return jsonb_build_object('game',edition.game,'revision',coalesce(saved.revision,0),
         'progress',saved.progress,'score',score);
   end if;
   if payload->>'challenge' is distinct from edition.challenge or payload->>'date' is distinct from today::text then
     return '{"error":"expired"}';
   end if;
   insert into osahitz.rounds(player,day) values(member.id,today) on conflict do nothing;
   select * into saved from osahitz.rounds where player=member.id and day=today for update;
   if saved.revision is distinct from (payload->>'revision')::int or score is not null or
     coalesce(jsonb_array_length(saved.progress->'scores'),0)>=5 then return '{"error":"stale"}';end if;
   nextdata:=payload->'progress';
   stage:=coalesce(jsonb_array_length(saved.progress->'scores'),0);
   if jsonb_array_length(nextdata->'scores') is distinct from stage
      or (nextdata->'scores') is distinct from coalesce(saved.progress->'scores','[]'::jsonb) then
     raise exception 'Incorrect stage';
   end if;
   if payload->>'done'='true' then
     score:=osahitz.grade(edition.solution,nextdata);
     select score-coalesce(sum(value::integer),0) into delta from jsonb_array_elements_text(nextdata->'scores');
     if delta not between 0 and 20 then raise exception 'Invalid delta';end if;
     nextdata:=jsonb_set(nextdata,'{scores}',(nextdata->'scores')||to_jsonb(delta));
     if stage=4 then
       insert into osahitz.results values(member.id,today,score);
     end if;
   end if;
   update osahitz.rounds r set progress=nextdata,revision=r.revision+1
     where r.player=member.id and r.day=today;
   return jsonb_build_object('progress',nextdata,'revision',saved.revision+1);
 end if;
 if action in ('join','enter','me') then
    return jsonb_build_object('hasPassword',member.passkey is not null,'canEdit',member.can_edit,'alias',member.alias,'centre',(select name from osahitz.centres where id=member.centre),
     'today',today,'score',(select points from osahitz.results where day=today and player=member.id));
 end if;
 if action='daily' then
   return (select case when payload->>'version'='2' then game else coalesce(legacy->'game',game) end from osahitz.days where day=today);
 end if;
 if action='cheer' then
   if coalesce(payload->>'phrase','') !~ '^[0-5]$' then return '{"error":"invalid"}';end if;
   insert into osahitz.cheers as m values(member.id,(payload->>'phrase')::smallint,now())
     on conflict(player) do update set phrase=excluded.phrase,sent_at=now() where m.sent_at<now()-interval '30 seconds';
   if not found then return '{"error":"slow"}'; end if;
   return '{"saved":true}';
 end if;
 if action='riddles' then
   return osahitz.artwork();
 end if;
 if action='submit' then
    if payload->>'date' is distinct from today::text then return '{"error":"expired"}';end if;
    select points into score from osahitz.results where day=today and player=member.id;
    if found then return jsonb_build_object('score',score); end if;
    select * into edition from osahitz.days where day=today;
    if not found then return '{"error":"edition"}';end if;
    if edition.challenge is distinct from payload->>'challenge' then
      if edition.legacy#>>'{game,id}'=payload->>'challenge' then edition.solution:=edition.legacy->'solution';
      else return '{"error":"edition"}';end if;
    end if;
    score:=osahitz.grade(edition.solution,payload->'answers');
    insert into osahitz.results values(member.id,today,score) on conflict do nothing;
    return jsonb_build_object('score',(select points from osahitz.results where day=today and player=member.id));
 end if;
 if action='board' then
   since_day:=case payload->>'period' when 'today' then today when 'all' then date '2000-01-01' else today-6 end;
   with individual as (
     select p.id,p.alias,c.name as centre,c.id as cid,sum(r.points)::integer as points,count(*)::int as days
     from osahitz.results r join osahitz.players p on r.player=p.id join osahitz.centres c on c.id=p.centre
     where c.active and r.day between since_day and today group by p.id,c.id
   ), people as (
     select alias,centre,points,days,id=member.id as mine,rank() over(order by points desc) as position,
        rank() over(partition by cid order by points desc) as local_position,cid=member.centre as local
     from individual
   ), groups as (
     select centre,round(avg(points),1) as points,count(*) as members,cid=member.centre as mine from individual group by cid,centre
   ), teams as (
     select *,rank() over(order by points desc) as position from groups
   )
   select jsonb_build_object('people',coalesce((select jsonb_agg(to_jsonb(p) order by position,alias,centre) from people p),'[]'),
     'teams',coalesce((select jsonb_agg(to_jsonb(c) order by position,centre) from teams c),'[]')) into response;
   return response||jsonb_build_object('from',since_day,'to',today,'cheers',
     (select coalesce(jsonb_agg(to_jsonb(m) order by m.sent desc),'[]') from (
       select p.alias,c.phrase,c.sent_at as sent from osahitz.cheers c join osahitz.players p on p.id=c.player
       where p.centre=member.centre and c.sent_at>now()-interval '24 hours' order by c.sent_at desc limit 8
     ) m));

 end if;
 raise exception 'unknown_action';
end $$;
