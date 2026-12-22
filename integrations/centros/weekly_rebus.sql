-- Only the gateway reads deck. The player and the Madrid date come from the session.
alter table osahitz.players add column if not exists all_rebuses boolean not null default false;
do $migration$
declare
  source text:=pg_get_functiondef('osahitz.handle(text,text,text,jsonb)'::regprocedure);
  previous text:=$old$return jsonb_build_object('daily',edition.game#>'{rebus,id}','images',osahitz.artwork());$old$;
  replacement text:=$new$return jsonb_build_object(
       'daily',edition.game#>>'{rebus,id}',
       'images',osahitz.artwork(),
       'allRebuses',member.all_rebuses,
       'weekly',coalesce((
         select jsonb_agg(d.game#>>'{rebus,id}' order by d.day desc)
         from osahitz.days d
         where d.day between today-6 and today
           and (d.day<today or score is not null)
           and d.game#>>'{rebus,id}' is not null
       ),'[]'::jsonb));$new$;
begin
  if strpos(source,replacement)=0 then
    if strpos(source,previous)=0 then raise exception 'Unexpected deck definition'; end if;
    execute replace(source,previous,replacement);
  end if;
end
$migration$;
