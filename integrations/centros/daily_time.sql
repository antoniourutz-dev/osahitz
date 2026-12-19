-- Apply after first_access.sql. Existing rounds are deliberately untimed.
alter table osahitz.rounds add column if not exists started_at timestamptz;
do $timing$
declare
 source text:=pg_get_functiondef('osahitz.handle(text,text,text,jsonb)'::regprocedure);
 previous text;
 replacement text;
begin
 previous:=$old$ saved osahitz.rounds; nextdata jsonb; stage int; delta int;$old$;
 replacement:=$new$ saved osahitz.rounds; nextdata jsonb; stage int; delta int;
 elapsed int; accuracy int; speed int;$new$;
 if strpos(source,replacement)=0 then
    if strpos(source,previous)=0 then raise exception 'Unexpected Osahitz function. Check migration order.'; end if;
    source:=replace(source,previous,replacement);
 end if;
 previous:=$old$   if action='vault' then
      select * into saved from osahitz.rounds where player=member.id and day=today;$old$;
 replacement:=$new$   if action='vault' then
      -- Only the server's daily challenge request starts a clock. A refresh,
      -- second device or previously started untimed round cannot reset it.
      if score is null and payload->'timed'='true'::jsonb then
        insert into osahitz.rounds(player,day,started_at,progress)
        values(member.id,today,statement_timestamp(),
          '{"scores":[],"skipped":[],"guesses":[],"hint":false,"crossword":{},"pairs":{},"rebus":[],"rebusHint":false,"soup":{}}')
        on conflict(player,day) do nothing;
      end if;
      select * into saved from osahitz.rounds where player=member.id and day=today;$new$;
 if strpos(source,replacement)=0 then
    if strpos(source,previous)=0 then raise exception 'Unexpected Osahitz function. Check migration order.'; end if;
    source:=replace(source,previous,replacement);
 end if;
 previous:=$old$   nextdata:=payload->'progress';$old$;
 replacement:=$new$   nextdata:=(payload->'progress')-'elapsedSeconds'-'startedAt'-'finalScore';$new$;
 if strpos(source,replacement)=0 then
    if strpos(source,previous)=0 then raise exception 'Unexpected Osahitz function. Check migration order.'; end if;
    source:=replace(source,previous,replacement);
 end if;
 previous:=$old$     if stage=4 then
       insert into osahitz.results values(member.id,today,score);$old$;
 replacement:=$new$     if stage=4 then
       if saved.started_at is not null then
         elapsed:=greatest(0,floor(extract(epoch from statement_timestamp()-saved.started_at))::int);
         accuracy:=(score*9+5)/10;
         speed:=((score-accuracy)*least(480,greatest(0,600-elapsed))+240)/480;
         score:=accuracy+speed;
         nextdata:=nextdata||jsonb_build_object('elapsedSeconds',elapsed,'finalScore',score);
       end if;
       insert into osahitz.results values(member.id,today,score);$new$;
 if strpos(source,replacement)=0 then
    if strpos(source,previous)=0 then raise exception 'Unexpected Osahitz function. Check migration order.'; end if;
    source:=replace(source,previous,replacement);
 end if;
 execute source;
end $timing$;
