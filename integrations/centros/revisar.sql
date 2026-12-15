-- Diagnóstico de solo lectura previo a la instalación en el proyecto compartido.
-- La salida indica qué permisos revisar. No modifica permisos ni datos.
select schemaname,tablename,policyname,cmd,roles,qual,with_check
from pg_policies
where 'authenticated'=any(roles) or 'public'=any(roles)
order by schemaname,tablename,policyname;

select n.nspname as esquema,c.relname as tabla,c.relrowsecurity as rls,
 has_table_privilege('authenticated',c.oid,'select') as lectura,
 has_table_privilege('authenticated',c.oid,'insert,update,delete') as escritura
from pg_class c join pg_namespace n on c.relnamespace=n.oid
where n.nspname in ('public','storage','osahitz') and c.relkind in ('r','p','v')
order by 1,2;

select n.nspname as esquema,p.proname as funcion,p.prosecdef as ejecuta_como_propietario
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and has_function_privilege('authenticated',p.oid,'execute')
order by 1,2;
