do $migration$
declare src text:=pg_get_functiondef('osahitz.handle(text,text,text,jsonb)'::regprocedure);
begin
 if array_length(string_to_array(src,$old$select alias,centre,points,days,id=member.id as mine$old$),1)<>2 then raise exception 'Unexpected standings query';end if;
 execute replace(src,$old$select alias,centre,points,days,id=member.id as mine$old$,$new$select alias,centre,points,days,
        case when since_day=today then (select (q.progress->>'elapsedSeconds')::int from osahitz.rounds q
          where q.player=individual.id and q.day=today and jsonb_typeof(q.progress->'elapsedSeconds')='number') end as "elapsedSeconds",
        id=member.id as mine$new$);
end $migration$;