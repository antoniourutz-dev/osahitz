-- Private practice checkpoints. The league never reads from this table.
create table osahitz.game_saves(
 player uuid not null references osahitz.players(id) on delete cascade,
 slot text not null,
 revision uuid not null,
 body text check (octet_length(body)<=160000),
 changed_at timestamptz not null default clock_timestamp(),
 primary key(player,slot)
);
alter table osahitz.game_saves enable row level security;
revoke all on osahitz.game_saves from public,anon,authenticated;

create function osahitz.resume_game(secret text,actor text,payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 pid uuid; name text; k text:=payload->>'slot'; item osahitz.game_saves;
 expected uuid; change_id uuid; data text;
begin
 if secret is null or not exists(select from osahitz.gateway where id and digest=sha256(convert_to(secret,'UTF8'))) then
   raise exception 'denied';
 end if;
 select p.id,p.alias into pid,name from osahitz.devices d
 join osahitz.players p on p.id=d.player join osahitz.centres c on c.id=p.centre
 where d.token=actor and d.verified and d.expires>now() and p.passkey is not null and c.active;
 if pid is null or name is distinct from payload->>'alias' then return '{"error":"session"}'; end if;
 if k is null then
   return jsonb_build_object('slots',coalesce((select jsonb_object_agg(s.slot,
      jsonb_build_object('version',s.revision,'data',s.body,'at',floor(extract(epoch from s.changed_at)*1000)))
      from osahitz.game_saves s where s.player=pid),'{}'::jsonb));
 end if;
 if k not in ('gurutzegrama','hitz_loturak','osasun_roskoa','kontsulta','stories','marathon',
    'soup','word','rebus','signs','identify','pairs','crossword','atlas','daily','training','review','lexical','recap')
    or jsonb_typeof(payload->'data') is null or jsonb_typeof(payload->'data') not in ('string','null')
    or payload->>'version' is null then return '{"error":"invalid"}';end if;
 expected:=(payload->>'base')::uuid;
 change_id:=(payload->>'version')::uuid;
 data:=payload->>'data';
 if data is not null and (octet_length(data)>160000 or jsonb_typeof(data::jsonb)<>'object') then return '{"error":"invalid"}'; end if;
 -- A completed game leaves a revision marker so an offline client cannot resurrect it.
 insert into osahitz.game_saves(player,slot,revision,body)
 select pid,k,change_id,data where expected is null on conflict do nothing returning * into item;
 if not found then
   update osahitz.game_saves s set revision=change_id,body=data,changed_at=clock_timestamp()
   where s.player=pid and s.slot=k and s.revision=expected and change_id<>expected returning * into item;
   if not found then
     select * into item from osahitz.game_saves s where s.player=pid and s.slot=k;
   end if;
 end if;
 return jsonb_build_object('saved',coalesce(item.revision=change_id and item.body is not distinct from data,false),
   'version',item.revision,'data',case when item.revision is distinct from change_id then item.body end,
   'at',floor(extract(epoch from item.changed_at)*1000));
end $$;
revoke all on function osahitz.resume_game(text,text,jsonb) from public,anon,authenticated;
grant execute on function osahitz.resume_game(text,text,jsonb) to anon;
create function public.osahitz_resume(secret text,actor text,payload jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select osahitz.resume_game(secret,actor,payload)
$$;
revoke all on function public.osahitz_resume(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.osahitz_resume(text,text,jsonb) to anon;
notify pgrst,'reload schema';
