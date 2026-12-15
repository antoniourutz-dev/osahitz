-- Proyecto existente. Se conservan las tablas y políticas de vocabulario.
begin;
create schema if not exists osahitz;
revoke all on schema osahitz from public,anon,authenticated;
create table osahitz.centres(
 id uuid primary key default gen_random_uuid(), name text not null unique,
 prefix text not null unique check(prefix ~ '^[A-Z]{3}$'), invitation bytea unique, active boolean default true not null
);
create table osahitz.gateway(id boolean primary key check(id), digest bytea not null);
create table osahitz.players(
 id uuid primary key default gen_random_uuid(), owner text unique not null,
 centre uuid not null references osahitz.centres, alias text not null, joined_at timestamptz not null default now()
);
create unique index alias_global on osahitz.players(lower(normalize(alias,NFKC)));
create index players_by_centre on osahitz.players(centre);
create table osahitz.days(day date primary key, challenge text not null, solution jsonb not null, game jsonb not null);
create table osahitz.results(
 player uuid references osahitz.players on delete cascade, day date references osahitz.days,
 points int not null check(points between 0 and 100), primary key(player,day)
);
create index scores_by_date on osahitz.results(day,player);
create table osahitz.attempts(owner text primary key, since timestamptz not null, count int not null);
create table osahitz.cheers(
 player uuid primary key references osahitz.players on delete cascade,
 phrase smallint not null check(phrase between 0 and 5), sent_at timestamptz not null default now()
);
alter table osahitz.centres enable row level security;
alter table osahitz.gateway enable row level security;
alter table osahitz.players enable row level security;
alter table osahitz.days enable row level security;
alter table osahitz.results enable row level security;
alter table osahitz.attempts enable row level security;
alter table osahitz.cheers enable row level security;
revoke all on all tables in schema osahitz from public,anon,authenticated;
-- Public artwork, no anonymous upload, update or delete policy.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('osahitz-jeroglificos','osahitz-jeroglificos',true,5242880,
 array['image/webp','image/jpeg','image/png'])
on conflict(id) do nothing;

-- Grade raw submissions against the immutable edition. No client point fields.
create or replace function osahitz.grade(keydata jsonb, answers jsonb) returns integer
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
revoke all on function osahitz.grade(jsonb,jsonb) from public,anon,authenticated;

-- A retry returns the first score. The result is immutable.
create function osahitz.handle(secret text, actor text, action text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 uid text:=actor; today date:=(now() at time zone 'Europe/Madrid')::date;
 member osahitz.players; centre_id uuid; nickname text; code text; tries int;
 edition osahitz.days; score int; since_day date; response jsonb;
begin
 if secret is null or not exists(select from osahitz.gateway where id and digest=sha256(convert_to(secret,'UTF8'))) then
   raise exception 'denied' using errcode='42501';
 end if;
 if action='status' then
   return jsonb_build_object('date',today,'centres',(select count(*) from osahitz.centres where active and invitation is not null),
     'ready',exists(select from osahitz.days where day=today));
 end if;
 if action='publish' then
   if payload->>'date' is distinct from today::text or payload->'game'->>'id' is distinct from payload->>'challenge'
     or jsonb_array_length(payload->'pairs') is distinct from 3 or (select count(*) from jsonb_object_keys(payload->'grid'))<>2
     or not coalesce((payload->'allowed') ? (payload->>'word'),false)
     or not coalesce((payload->'options') ? (payload->>'answer'),false) then raise exception 'Invalid edition';end if;
   insert into osahitz.days values(today,payload->>'challenge',payload-'game',payload->'game') on conflict do nothing;
   return jsonb_build_object('date',today,'ready',true);
 end if;
 if uid is null or uid !~ '^[a-f0-9]{64}$' or octet_length(payload::text)>16384 then raise exception 'session_required';end if;
 select * into member from osahitz.players where owner=uid;
 if action='join' and member.id is null then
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
   insert into osahitz.players(centre,owner,alias) values(centre_id,uid,nickname) on conflict do nothing;
   select * into member from osahitz.players where owner=uid;
   if member.id is null then return '{"error":"taken"}';end if;
 end if;
 if member.id is null then return null;end if;
 if not exists(select from osahitz.centres where id=member.centre and active) then return '{"error":"disabled"}';end if;
 if action in ('join','me') then
    return jsonb_build_object('alias',member.alias,'centre',(select name from osahitz.centres where id=member.centre),
     'today',today,'score',(select points from osahitz.results where day=today and player=member.id));
 end if;
 if action='daily' then return (select game from osahitz.days where day=today);end if;
 if action='cheer' then
   if coalesce(payload->>'phrase','') !~ '^[0-5]$' then return '{"error":"invalid"}';end if;
   insert into osahitz.cheers as m values(member.id,(payload->>'phrase')::smallint,now())
     on conflict(player) do update set phrase=excluded.phrase,sent_at=now() where m.sent_at<now()-interval '30 seconds';
   if not found then return '{"error":"slow"}'; end if;
   return '{"saved":true}';
 end if;
 if action='riddles' then
   return (select coalesce(jsonb_agg(jsonb_build_object('name',name,'version',extract(epoch from updated_at)::bigint) order by name),'[]')
     from storage.objects where bucket_id='osahitz-jeroglificos' and name ~ '^juegos/[0-9]{3,5}__[a-z0-9-]+(__[a-z0-9-]+)?[.](webp|png|jpe?g)$');
 end if;
 if action='submit' then
    if payload->>'date' is distinct from today::text then return '{"error":"expired"}';end if;
    select points into score from osahitz.results where day=today and player=member.id;
    if found then return jsonb_build_object('score',score); end if;
    select * into edition from osahitz.days where day=today;
    if not found or edition.challenge is distinct from payload->>'challenge' then return '{"error":"edition"}';end if;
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
revoke all on function osahitz.handle(text,text,text,jsonb) from public,anon,authenticated;
grant usage on schema osahitz to anon;
grant execute on function osahitz.handle(text,text,text,jsonb) to anon;
create function public.osahitz_club(secret text,actor text,action text,payload jsonb)
 returns jsonb language sql security invoker set search_path='' as $$
 select osahitz.handle(secret,actor,action,payload);
$$;
revoke all on function public.osahitz_club(text,text,text,jsonb) from public,authenticated,anon;
grant execute on function public.osahitz_club(text,text,text,jsonb) to anon;
-- The private installation keys are populated separately, not tracked in source control.
insert into osahitz.centres(name,prefix) values
('Casco Viejo', 'CAS'),
('Aranbizkarra 1', 'ARA'),
('Aranbizkarra 2', 'ARB'),
('Salburua', 'SAL'),
('Olaguibel', 'OLA'),
('Olarizu', 'OLZ'),
('San Martín', 'MAR'),
('Gazalbide-Txagorritxu', 'GAZ'),
('Lakua-Arriaga', 'LAK'),
('Lakuabizkarra', 'LBZ'),
('Sansomendi', 'SAN'),
('Habana-Cuba', 'HAB'),
('Abetxuko', 'ABE'),
('Zaramaga', 'ZAR'),
('Zabalgana', 'ZAB');
commit;
