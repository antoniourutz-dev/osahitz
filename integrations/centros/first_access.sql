-- After passwords.sql. Only a privileged operator issues a temporary code for a
-- specific legacy player with no password. No credentials are embedded here.
alter table osahitz.players
  add column if not exists activation_digest text,
  add column if not exists activation_until timestamptz;
do $migration$
declare
 source text:=pg_get_functiondef('osahitz.handle(text,text,text,jsonb)'::regprocedure);
 previous text:=$old$     if member.passkey is null then return '{"error":"setup"}';end if;
     if payload->>'proof' !~ '^s2:[a-f0-9]{64}$' then return '{"error":"upgrade"}';end if;
     if member.passkey ~ '^[a-f0-9]{64}$' and member.passkey=payload->>'legacyProof' then
       update osahitz.players set passkey=payload->>'proof' where id=member.id and passkey=member.passkey;
     elsif member.passkey is distinct from payload->>'proof' then return '{"error":"credentials"}';end if;
     delete from osahitz.devices where expires<=now();
     insert into osahitz.devices(token,player,verified) values(uid,member.id,true);
$old$;
 replacement text:=$new$     if member.passkey is null then
       if member.activation_digest is null then return '{"error":"setup"}';end if;
       if member.activation_until is null or member.activation_until<=clock_timestamp()
          or member.activation_digest is distinct from payload->>'activationDigest'
       then return '{"error":"activationInvalid"}';end if;
       if not exists(select from osahitz.centres where id=member.centre and active) then return '{"error":"disabled"}';end if;
       -- Checking the temporary password never issues a session. Consume it only
       -- with the verified new password, including a second expiry check under contention.
       if payload->'finishActivation' is distinct from 'true'::jsonb then return '{"error":"changeRequired"}';end if;
       if coalesce(payload->>'proof','') !~ '^s2:[a-f0-9]{64}$' then return '{"error":"password"}';end if;
       update osahitz.players p set passkey=payload->>'proof', owner=uid, legacy_import=false,
          activation_digest=null,activation_until=null
        where p.id=member.id and p.passkey is null and p.activation_digest=payload->>'activationDigest'
          and p.activation_until>clock_timestamp() returning p.* into member;
       if not found then return '{"error":"credentials"}';end if;
       delete from osahitz.devices where player=member.id and not verified;
     else
       if payload->'finishActivation'='true'::jsonb then return '{"error":"credentials"}';end if;
       if payload->>'proof' !~ '^s2:[a-f0-9]{64}$' then return '{"error":"upgrade"}';end if;
       if member.passkey ~ '^[a-f0-9]{64}$' and member.passkey=payload->>'legacyProof' then
         update osahitz.players set passkey=payload->>'proof' where id=member.id and passkey=member.passkey;
       elsif member.passkey is distinct from payload->>'proof' then return '{"error":"credentials"}';end if;
       delete from osahitz.devices where expires<=now();
       insert into osahitz.devices(token,player,verified) values(uid,member.id,true);
     end if;
$new$;
 owner_before text:=$old$   update osahitz.players set passkey=payload->>'proof' where id=member.id and passkey is null;$old$;
 owner_after text:=$new$   update osahitz.players set passkey=payload->>'proof',activation_digest=null,activation_until=null where id=member.id and passkey is null;$new$;
begin
 if strpos(source,replacement)>0 and strpos(source,owner_after)>0 then return;end if;
 if strpos(source,previous)=0 or strpos(source,owner_before)=0 then
    raise exception 'Unexpected Osahitz function. Apply passwords.sql first';
 end if;
 execute replace(replace(source,previous,replacement),owner_before,owner_after);
end $migration$;
