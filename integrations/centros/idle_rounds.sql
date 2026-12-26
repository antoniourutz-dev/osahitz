-- Apply after daily_time.sql and feedback.sql. No change to results,
-- player sessions, scores, anti-replay revisions or started rounds.
set local lock_timeout='3s';

create or replace function osahitz.expire_untouched()
returns void language plpgsql security invoker set search_path='' as $idle$
begin
  -- Revision zero and the exact opening state are both required. Skip any
  -- account with an unsent daily edit, a result or a concurrent write.
  with candidates as (
    select r.player,r.day from osahitz.rounds r
     where r.revision=0 and r.started_at<=statement_timestamp()-interval '30 minutes'
       and r.progress-'testRevision'='{"scores":[],"skipped":[],"guesses":[],"hint":false,"crossword":{},"pairs":{},"rebus":[],"rebusHint":false,"soup":{}}'::jsonb
       and not exists(select from osahitz.results x where x.player=r.player and x.day=r.day)
       and not exists(select from osahitz.game_saves s where s.player=r.player and s.slot='daily' and s.body is not null
            and s.body::jsonb->>'date'=r.day::text and (coalesce(s.body::jsonb->>'draft','')<>'' or
              (s.body::jsonb-array['id','date','draft','stage','attempts','crossword','pairs','soup'])<>'{}'::jsonb or
              s.body::jsonb->>'attempts' is distinct from '0' or s.body::jsonb->>'stage' is distinct from '0' or
              s.body::jsonb->'crossword' is distinct from '{}'::jsonb or s.body::jsonb->'pairs' is distinct from '{}'::jsonb or
              s.body::jsonb->'soup' is distinct from '{}'::jsonb))
     for update of r skip locked
  )
  update osahitz.rounds r set started_at=null,progress=r.progress||'{"idleStart":true}'::jsonb
   from candidates c where r.player=c.player and r.day=c.day and r.revision=0;

  -- Old clients could leave a rosco with a timer but no moves. Keep its
  -- revision so an offline client that has since answered can still sync.
  with blanks as (
    select s.player,s.revision from osahitz.game_saves s
     where slot='osasun_roskoa' and body is not null and changed_at<=statement_timestamp()-interval '30 minutes'
       and body::jsonb @> '{"config":{"gameType":"osasun_roskoa"},"draft":{"hintsUsed":0},"combo":0,"best":0,"show":false}'::jsonb
       and body::jsonb#>'{draft,answers}'='{}' and body::jsonb#>'{draft,verifiedKeys}'='[]'
       and body::jsonb#>'{draft,assistedCodes}'='[]' and body::jsonb->'wrong'='[]' and body::jsonb->'nudges'='[]'
       and body::jsonb->'filterAnswers'='{}' and body::jsonb->>'run' is null
       and not (body::jsonb ? 'played') and coalesce(body::jsonb#>>'{draft,blitzMode}','false')='false'
     for update of s skip locked
  )
  update osahitz.game_saves s set body=null,changed_at=clock_timestamp()
   from blanks b where s.player=b.player and s.slot='osasun_roskoa' and s.revision=b.revision;
end $idle$;
revoke all on function osahitz.expire_untouched() from public,anon,authenticated;

-- Re-arm only expired, zero-move rounds. A stale tab can submit a first
-- answer at the same time as expiry. Re-arm on the locked checkpoint too.
do $patch$
declare
  src text:=pg_get_functiondef('osahitz.handle(text,text,text,jsonb)'::regprocedure);
  before_vault text:=$a$      select * into saved from osahitz.rounds where player=member.id and day=today;$a$;
  before_move text:=$a$   if saved.progress?'pauseMs' then return '{"error":"stale"}';end if;$a$;
begin
  if strpos(src,'idleStart')>0 then return;end if;
  if array_length(string_to_array(src,before_vault),1)<>2 or
     array_length(string_to_array(src,before_move),1)<>2 then
    raise exception 'Unexpected Osahitz daily function. Review current version first.';
  end if;
  src:=replace(src,before_vault,$a$      if score is null and payload->'timed'='true'::jsonb then
        update osahitz.rounds r set started_at=statement_timestamp(),progress=r.progress-'idleStart'
         where r.player=member.id and r.day=today and r.revision=0
           and r.started_at is null and r.progress->'idleStart'='true'::jsonb;
      end if;
$a$||before_vault);
  src:=replace(src,before_move,before_move||$a$
   if saved.revision=0 and saved.started_at is null and saved.progress->'idleStart'='true'::jsonb then
     update osahitz.rounds r set started_at=statement_timestamp(),progress=r.progress-'idleStart'
       where r.player=member.id and r.day=today returning * into saved;
   end if;$a$);
  src:=replace(src,$a$nextdata:=(payload->'progress')-$a$,$a$nextdata:=(payload->'progress')-'idleStart'-$a$);
  execute src;
end $patch$;
select osahitz.expire_untouched();
select cron.schedule('osahitz-close-unused-rounds','*/5 * * * *','select osahitz.expire_untouched()');
