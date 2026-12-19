-- Apply after daily_time.sql. Only operators can designate test players.
alter table osahitz.players add column if not exists test_player boolean not null default false;
do $practice$
declare
 source text:=pg_get_functiondef('osahitz.handle(text,text,text,jsonb)'::regprocedure);
 previous text;
 replacement text;
begin
 previous:=$old$ if action in ('vault','checkpoint','deck','receipt') then$old$;
 replacement:=$new$ if member.test_player and action in ('submit','receipt','cheer') then return '{"error":"practice"}';end if;
 if action in ('vault','checkpoint','deck','receipt') then$new$;
 if strpos(source,replacement)=0 then
    if strpos(source,previous)=0 then raise exception 'Unexpected Osahitz function. Check migration order.'; end if;
    source:=replace(source,previous,replacement);
 end if;
 previous:=$old$   if action='vault' then$old$;
 replacement:=$new$   if action='vault' then
      if payload->'restart'='true'::jsonb then
        if not member.test_player then return '{"error":"denied"}';end if;
        if payload->>'challenge' is distinct from edition.challenge or payload->>'date' is distinct from today::text then return '{"error":"expired"}';end if;
        update osahitz.rounds r set revision=r.revision+1,started_at=statement_timestamp(),
          progress='{"scores":[],"skipped":[],"guesses":[],"hint":false,"crossword":{},"pairs":{},"rebus":[],"rebusHint":false,"soup":{}}'::jsonb||jsonb_build_object('testRevision',r.revision+1)
        where r.player=member.id and r.day=today and r.revision=(payload->>'revision')::int
          and jsonb_array_length(r.progress->'scores')=5;
        if not found then return '{"error":"stale"}';end if;
      end if;$new$;
 if strpos(source,replacement)=0 then
    if strpos(source,previous)=0 then raise exception 'Unexpected Osahitz function. Check migration order.'; end if;
    source:=replace(source,previous,replacement);
 end if;
 previous:=$old$          '{"scores":[],"skipped":[],"guesses":[],"hint":false,"crossword":{},"pairs":{},"rebus":[],"rebusHint":false,"soup":{}}')$old$;
 replacement:=$new$          '{"scores":[],"skipped":[],"guesses":[],"hint":false,"crossword":{},"pairs":{},"rebus":[],"rebusHint":false,"soup":{}}'::jsonb||case when member.test_player then '{"testRevision":0}'::jsonb else '{}'::jsonb end)$new$;
 if strpos(source,replacement)=0 then
    if strpos(source,previous)=0 then raise exception 'Unexpected Osahitz function. Check migration order.'; end if;
    source:=replace(source,previous,replacement);
 end if;
 previous:=$old$       insert into osahitz.results values(member.id,today,score);$old$;
 replacement:=$new$       if not member.test_player then
         insert into osahitz.results values(member.id,today,score);
       end if;$new$;
 if strpos(source,replacement)=0 then
    if strpos(source,previous)=0 then raise exception 'Unexpected Osahitz function. Check migration order.'; end if;
    source:=replace(source,previous,replacement);
 end if;
 previous:=$old$   update osahitz.rounds r set progress=nextdata,revision=r.revision+1$old$;
 replacement:=$new$   if member.test_player then
     nextdata:=nextdata||jsonb_build_object('testRevision',saved.revision+1);
   end if;
   update osahitz.rounds r set progress=nextdata,revision=r.revision+1$new$;
 if strpos(source,replacement)=0 then
    if strpos(source,previous)=0 then raise exception 'Unexpected Osahitz function. Check migration order.'; end if;
    source:=replace(source,previous,replacement);
 end if;
 previous:=$old$'canEdit',member.can_edit,'alias'$old$;
 replacement:=$new$'canEdit',member.can_edit,'testPlayer',member.test_player,'alias'$new$;
 if strpos(source,replacement)=0 then
    if strpos(source,previous)=0 then raise exception 'Unexpected Osahitz function. Check migration order.'; end if;
    source:=replace(source,previous,replacement);
 end if;
 previous:=$old$where c.active and r.day between since_day and today$old$;
 replacement:=$new$where c.active and not p.test_player and r.day between since_day and today$new$;
 if strpos(source,replacement)=0 then
    if strpos(source,previous)=0 then raise exception 'Unexpected Osahitz function. Check migration order.'; end if;
    source:=replace(source,previous,replacement);
 end if;
 execute source;
end $practice$;
