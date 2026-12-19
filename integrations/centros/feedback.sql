-- Apply after test_player.sql.
do $feedback$
declare
 source text:=pg_get_functiondef('osahitz.handle(text,text,text,jsonb)'::regprocedure);
 previous text:=$old$     if stage=4 then
       if saved.started_at is not null then
         elapsed:=greatest(0,floor(extract(epoch from statement_timestamp()-saved.started_at))::int);$old$;
 replacement text:=$new$     -- Count only automatic breaks between scored rounds. The fifth
     -- confirmation runs after the score is sealed. Never trust client times.
     if stage<4 and payload->'feedback'='true'::jsonb then
       nextdata:=nextdata||jsonb_build_object('feedbackCount',coalesce((saved.progress->>'feedbackCount')::int,0)+1);
     end if;
     if stage=4 then
       if saved.started_at is not null then
         elapsed:=greatest(0,floor(extract(epoch from statement_timestamp()-saved.started_at)
           -1.5*least(4,coalesce((saved.progress->>'feedbackCount')::int,0)))::int);$new$;
begin
 if strpos(source,replacement)>0 then return;end if;
 if strpos(source,previous)=0 then raise exception 'Unexpected Osahitz function. Check migration order.'; end if;
 execute replace(source,previous,replacement);
end $feedback$;
