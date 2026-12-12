-- Optional dedicated league project. Never applied by the web build.
begin;
create schema egunero;
revoke all on schema egunero from public, anon, authenticated;
create table egunero.days (
 day date primary key, challenge text not null, solution jsonb not null
);
create table egunero.rooms (
 id uuid primary key default gen_random_uuid(), creator uuid not null references auth.users on delete cascade,
 title text not null, mode text not null check(mode in ('group','center','service','specialty')),
 invitation uuid not null unique default gen_random_uuid(), created_at timestamptz not null default now()
);
create table egunero.members (
 room uuid references egunero.rooms on delete cascade, player uuid references auth.users on delete cascade,
 alias text not null, team text not null, joined_at timestamptz not null default now(), primary key(room,player)
);
create unique index member_name on egunero.members(room,lower(alias));
create table egunero.results (
 player uuid references auth.users on delete cascade, day date references egunero.days,
 points int not null check(points between 0 and 100), primary key(player,day)
);
create table egunero.entries (
 room uuid, player uuid, day date, primary key(room,player,day),
 foreign key(room,player) references egunero.members on delete cascade,
 foreign key(player,day) references egunero.results on delete cascade
);
alter table egunero.days enable row level security;
alter table egunero.rooms enable row level security;
alter table egunero.members enable row level security;
alter table egunero.results enable row level security;
alter table egunero.entries enable row level security;
revoke all on all tables in schema egunero from public,anon,authenticated;

-- Write once from a trusted publishing job, never from a browser.
create function public.egunero_publish(payload jsonb) returns void language plpgsql
security definer set search_path='' as $$
declare today date := (now() at time zone 'Europe/Madrid')::date;
begin
 if payload->>'date' is distinct from today::text or
   jsonb_array_length(payload->'pairs') is distinct from 3 or
   (select count(*) from jsonb_object_keys(payload->'grid')) is distinct from 2 or
   coalesce(payload->>'word','') !~ '^[A-Z]{5}$' or
   not coalesce((payload->'allowed') ? (payload->>'word'),false) or
   not coalesce((payload->'options') ? (payload->>'answer'),false)
 then raise exception 'Invalid edition'; end if;
 insert into egunero.days values(today,payload->>'challenge',payload) on conflict do nothing;
 if not exists(select 1 from egunero.days where day=today and solution=payload) then
   raise exception 'Edition is frozen';
 end if;
end $$;
revoke all on function public.egunero_publish(jsonb) from public,anon,authenticated;
grant execute on function public.egunero_publish(jsonb) to service_role;

-- Grade raw submissions against the immutable edition. No client point fields.
create function egunero.grade(keydata jsonb, answers jsonb) returns integer
language plpgsql immutable set search_path='' as $$
declare guesses jsonb:=answers->'guesses'; grid jsonb:=answers->'crossword';
 pairs jsonb:=answers->'pairs'; word text:=keydata->>'word'; n int; hits int; total int:=0;
begin
 if jsonb_typeof(guesses) is distinct from 'array' or jsonb_typeof(grid) is distinct from 'object'
    or jsonb_typeof(pairs) is distinct from 'object' or jsonb_typeof(answers->'hint') is distinct from 'boolean'
 then raise exception 'Invalid submission'; end if;
 n:=jsonb_array_length(guesses);
 if n>5 or (select count(distinct value) from jsonb_array_elements_text(guesses))<>n
    or exists(select from jsonb_array_elements_text(guesses) where not ((keydata->'allowed') ? value))
    or (guesses ? word and guesses->>-1 <> word) then raise exception 'Invalid guesses'; end if;
 if guesses->>-1=word then total:=25-4*(n-1)-case when (answers->>'hint')::boolean then 3 else 0 end; end if;
 select count(*) into hits from jsonb_each_text(keydata->'grid') e where grid->>e.key=e.value;
 total:=total+round(25.0*hits/2)::int;
 if answers->>'question'=keydata->>'answer' then total:=total+25; end if;
 select count(*) into hits from jsonb_array_elements_text(keydata->'pairs') p where pairs->>p.value=p.value;
 return total+round(25.0*hits/3)::int;
end $$;
revoke all on function egunero.grade(jsonb,jsonb) from public,anon,authenticated;

create function egunero.manage(action text, payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid(); today date:=(now() at time zone 'Europe/Madrid')::date;
 rid uuid:=(payload->>'room')::uuid; edition egunero.days; points integer;
 nickname text:=trim(payload->>'alias'); squad text:=trim(payload->>'team');
 title text:=trim(payload->>'title'); board jsonb; teams jsonb; since_day date;
begin
 if uid is null or not exists(select from auth.users u where u.id=uid and u.email_confirmed_at is not null)
    or octet_length(payload::text)>16384 then raise exception 'Account required'; end if;
 if action='list' then
   return coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'title',r.title,'mode',r.mode,'alias',m.alias,'team',m.team,
    'invite',case when r.creator=uid then r.invitation end) order by r.created_at)
    from egunero.members m join egunero.rooms r on r.id=m.room where m.player=uid),'[]');
 end if;
 if action in ('create','join') then
   perform 1 from auth.users where id=uid for update;
   if (select count(*) from egunero.members where player=uid)>=20 or
     coalesce(nickname,'') !~ '^[[:alnum:] _-]{2,24}$' or coalesce(squad,'') !~ '^[[:alnum:] _-]{2,32}$'
   then raise exception 'Invalid membership'; end if;
   if action='create' then
     if coalesce(title,'') !~ '^[[:alnum:] _-]{2,40}$' then raise exception 'Invalid name'; end if;
     insert into egunero.rooms(creator,title,mode) values(uid,title,payload->>'mode') returning id into rid;
   else
     select r.id into strict rid from egunero.rooms r where r.invitation=(payload->>'invite')::uuid for update;
   end if;
   insert into egunero.members values(rid,uid,nickname,squad,now());
   return to_jsonb(rid);
 end if;
 if not exists(select from egunero.members where room=rid and player=uid) then raise exception 'Private group'; end if;
 if action='rotate' then
   update egunero.rooms set invitation=gen_random_uuid() where id=rid and creator=uid;
   if not found then raise exception 'Owner required'; end if;
   return 'true';
 elsif action='leave' then
   if exists(select from egunero.rooms where id=rid and creator=uid) then raise exception 'Owner cannot leave'; end if;
   delete from egunero.members where room=rid and player=uid; return 'true';
 elsif action='submit' then
   select * into strict edition from egunero.days where day=today;
   if payload->>'date' is distinct from today::text or payload->>'challenge' is distinct from edition.challenge
     then raise exception 'Wrong edition'; end if;
   points:=egunero.grade(edition.solution,payload->'answers');
   insert into egunero.results values(uid,today,points) on conflict do nothing;
   insert into egunero.entries values(rid,uid,today) on conflict do nothing;
   return (select to_jsonb(r.points) from egunero.results r where r.day=today and r.player=uid);
 elsif action='board' then
   since_day:=case when payload->>'period'='week' then today-extract(isodow from today)::int+1 else today end;
   with individual as (
     select m.player,m.alias,m.team,sum(r.points) score,count(*) days from egunero.entries e
     join egunero.members m using(room,player) join egunero.results r using(player,day)
     where e.room=rid and e.day between since_day and today group by m.player,m.alias,m.team
   ), ranked as (
     select alias,team,score,days,player=uid mine,rank() over(order by score desc) position from individual
   ), groups as (
     select min(team) team,round(avg(score),1) score,count(*) members from individual group by lower(team)
   ), ranked_groups as (
     select *,rank() over(order by score desc) position from groups
   )
   select (select jsonb_agg(to_jsonb(i) order by position,alias) from ranked i),
          (select jsonb_agg(to_jsonb(g) order by position,team) from ranked_groups g) into board,teams;
   return jsonb_build_object('players',coalesce(board,'[]'),'teams',coalesce(teams,'[]'),
     'submitted',exists(select from egunero.entries where room=rid and player=uid and day=today),
     'available',exists(select from egunero.days where day=today));
 end if;
 raise exception 'Unknown action';
end $$;
revoke all on function egunero.manage(text,jsonb) from public,anon;
grant usage on schema egunero to authenticated;
grant execute on function egunero.manage(text,jsonb) to authenticated;
create function public.egunero_league(action text, payload jsonb) returns jsonb
language sql security invoker set search_path='' as $$select egunero.manage(action,payload)$$;
revoke all on function public.egunero_league(text,jsonb) from public,anon;
grant execute on function public.egunero_league(text,jsonb) to authenticated;
commit;
