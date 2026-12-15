import {isFinished} from '../storage/egunero';
import {useEffect,useState} from 'react';
import {createClient} from '@supabase/supabase-js';
import {leagueSubmission} from '../data/league';
import type {EguneroSession} from '../storage/egunero';
import type {UILang} from '../types/osasun';

type Room={id:string;title:string;mode:string;alias:string;team:string;invite:string|null};
type Line={position:number;alias?:string;team:string;score:number;mine?:boolean;members?:number;days?:number};
type Board={players:Line[];teams:Line[];available:boolean;submitted:boolean};
function makeClient(){return createClient(import.meta.env.VITE_LEAGUE_URL,import.meta.env.VITE_LEAGUE_PUBLIC_KEY,{auth:{storageKey:'osahitz-league-v1',detectSessionInUrl:false}});}
let instance:ReturnType<typeof makeClient>|undefined;
function client(){
  return instance??=makeClient();
}
async function request<T>(action:string,payload:object={}):Promise<T>{
  const {data,error}=await client().rpc('egunero_league',{action,payload});
  if(error)throw error;
  return data as T;
}

export function LeaguePanel({lang,result}:{lang:UILang;result:EguneroSession|null}){
  const t=(eu:string,es:string)=>lang==='eu'?eu:es;
  const [rooms,setRooms]=useState<Room[]|null>(null);
  const [room,setRoom]=useState('');
  const [board,setBoard]=useState<Board|null>(null);
  const [period,setPeriod]=useState('day');
  const [teams,setTeams]=useState(false);
  const [email,setEmail]=useState('');
  const [sent,setSent]=useState(false);
  const [create,setCreate]=useState(false);
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const [refresh,setRefresh]=useState(0);
  const selected=rooms?.find(r=>r.id===room);
  const reload=async(id?:string)=>{
    const groups=await request<Room[]>('list');
    setRooms(groups);setRoom(id??groups[0]?.id??'');setRefresh(n=>n+1);
  };
  const act=async(fn:()=>Promise<void>)=>{
    if(busy)return;
    setBusy(true);setNotice('');
    try{await fn();}catch{setNotice(t('Egiaztatu datuak eta konexioa. Saiatu berriro.','Comprueba los datos, el acceso y la conexión. Vuelve a intentarlo.'));}
    finally{setBusy(false);}
  };
  useEffect(()=>{
    let live=true;
    const sub=client().auth.onAuthStateChange((event,session)=>{
      if(!session){setRooms(null);setRoom('');setBoard(null);return;}
      if(event==='INITIAL_SESSION'||event==='SIGNED_IN')setTimeout(()=>{
        if(live)void reload().catch(()=>setNotice(t('Ezin izan dira taldeak kargatu.','No se han podido cargar los grupos.')));
      },0);
    });
    return ()=>{live=false;sub.data.subscription.unsubscribe();};
  },[]);
  useEffect(()=>{
    let live=true;
    setBoard(null);
    if(room)void request<Board>('board',{room,period}).then(b=>{if(live)setBoard(b);})
      .catch(()=>{if(live)setNotice(t('Ezin izan da sailkapena kargatu.','No se pudo cargar la clasificación.'));});
    return ()=>{live=false;};
  },[room,period,refresh,result?.date]);
  const modes=[['group',t('Lankideak','Compañeros')],['center',t('Zentroak','Centros')],['service',t('Zerbitzuak','Servicios')],['specialty',t('Espezialitateak','Especialidades')]];
  return <section className="eg-league">
    <h3>{t('Liga pribatuak','Ligas privadas')}</h3>
    <p>{t('Erabili ezizen bat. Ez sartu pazienteen daturik.','Usa un alias. No introduzcas datos de pacientes.')}</p>
    {notice&&<p role="status">{notice}</p>}
    <fieldset disabled={busy}>
    {rooms===null?<form onSubmit={e=>{
      e.preventDefault();const token=String(new FormData(e.currentTarget).get('code')||'').trim();
      void act(async()=>{
        if(sent){
          const {error}=await client().auth.verifyOtp({email,token,type:'email'});
          if(error)throw error;
          setSent(false);setEmail('');
        }else{
          const {error}=await client().auth.signInWithOtp({email});
          if(error)throw error;
          setSent(true);
        }
      });
    }}>
      <label>{t('Posta elektronikoa','Correo electrónico')}<input type="email" autoComplete="email" value={email} readOnly={sent} required onChange={e=>setEmail(e.target.value)}/></label>
      {sent&&<label>{t('Postaz jasotako kodea','Código recibido por correo')}<input name="code" autoComplete="one-time-code" inputMode="numeric" required/></label>}
      <button className="eg-main">{sent?t('Sartu','Entrar'):t('Jaso kodea eta sortu kontua behar bada','Recibir código y crear cuenta si hace falta')}</button>
      {sent&&<button type="button" onClick={()=>setSent(false)}>{t('Aldatu helbidea','Cambiar correo')}</button>}
    </form>:<>
      <select aria-label={t('Liga','Liga')} value={room} onChange={e=>{setRoom(e.target.value);setNotice('');}}>
        {rooms.map(r=><option key={r.id} value={r.id}>{r.title} · {r.team}</option>)}
        <option value="">{t('Beste liga bat','Crear o unirme a otra liga')}</option>
      </select>
      {!selected?<form onSubmit={e=>{
        e.preventDefault();const fields=Object.fromEntries(new FormData(e.currentTarget));
        void act(async()=>reload(await request<string>(create?'create':'join',fields)));
      }}>
        <div className="eg-segments">{[false,true].map(c=><button type="button" key={String(c)} aria-pressed={c===create} onClick={()=>setCreate(c)}>{c?t('Sortu','Crear'):t('Bat egin','Unirme')}</button>)}</div>
        {create?<><label>{t('Ligaren izena','Nombre de la liga')}<input required name="title" minLength={2} maxLength={40}/></label>
          <label>{t('Modalitatea','Modalidad')}<select name="mode">{modes.map(([k,label])=><option key={k} value={k}>{label}</option>)}</select></label></>
          :<label>{t('Gonbidapen-kodea','Código de invitación')}<input name="invite" required maxLength={36}/></label>}
        <label>{t('Ezizena','Alias')}<input name="alias" required minLength={2} maxLength={24}/></label>
        <label>{t('Taldea, zentroa edo zerbitzua','Equipo, centro o servicio')}<input name="team" required minLength={2} maxLength={32}/></label>
        <p>{t('Taldekideek ezizena, taldea eta bidalitako puntuak ikusiko dituzte.','Los miembros verán tu alias, equipo y las puntuaciones que envíes.')}</p>
        <button className="eg-main">{create?t('Liga sortu','Crear liga'):t('Ligan sartu','Unirme a la liga')}</button>
      </form>:<>
        <p>{selected.alias} · {modes.find(m=>m[0]===selected.mode)?.[1]}</p>
        <div className="eg-segments">{['day','week'].map(p=><button key={p} aria-pressed={period===p} onClick={()=>setPeriod(p)}>{p==='day'?t('Gaur','Hoy'):t('Astea','Semana')}</button>)}</div>
        <div className="eg-segments">{[false,true].map(team=><button key={String(team)} aria-pressed={teams===team} onClick={()=>setTeams(team)}>{team?t('Taldeak','Equipos'):t('Banaka','Individual')}</button>)}</div>
        {board&&<>
          <p>{teams?t('Parte-hartzaile aktiboen batezbestekoa.','Media por participante activo.'):period==='week'?t('Astelehenetik pilatutako puntuak.','Puntos acumulados desde el lunes.'):t('Eguneko puntuak.','Puntos del día.')}</p>
          {(teams?board.teams:board.players).length===0&&<p>{t('Oraindik ez dago emaitzarik.','Todavía no hay resultados.')}</p>}
          <ol>{(teams?board.teams:board.players).map(line=><li key={line.alias??line.team} data-mine={line.mine}>
            <strong>{line.position}</strong><span>{line.alias??line.team}<small>{line.alias?line.team:'× '+line.members}</small></span><b>{line.score}</b>
          </li>)}</ol>
          {!board.available?<p>{t('Gaurko edizioa argitaratu gabe dago.','La edición de la liga aún no se ha publicado.')}</p>:board.submitted?
            <p>{t('Gaurko emaitza jasota.','Resultado registrado hoy.')}</p>:isFinished(result)&&!result.reviewing?
            <button className="eg-main" onClick={()=>act(async()=>{
              const points=await request<number>('submit',leagueSubmission(room,result));
              setNotice(t('Zerbitzariaren puntuazioa','Puntuación del servidor')+' · '+points+'/100');setRefresh(n=>n+1);
            })}>{t('Bidali erantzunak liga honetara','Enviar respuestas a esta liga')}</button>:<p>{t('Amaitu Egunero lehenik.','Completa Egunero para enviar tu resultado.')}</p>}
        </>}
        <button onClick={()=>setRefresh(n=>n+1)}>{t('Eguneratu','Actualizar')}</button>
        {selected.invite?<details><summary>{t('Gonbidapen pribatua','Invitación privada')}</summary>
          <code>{selected.invite}</code>
          <button onClick={()=>act(async()=>{await navigator.clipboard.writeText(selected.invite!);setNotice(t('Kopiatuta','Código copiado'));})}>{t('Kopiatu','Copiar código')}</button>
          <button onClick={()=>act(async()=>{await request('rotate',{room});await reload(room);})}>{t('Kode berria sortu','Invalidar y renovar código')}</button>
        </details>:<details><summary>{t('Liga utzi','Salir de la liga')}</summary>
          <button onClick={()=>act(async()=>{await request('leave',{room});await reload();})}>{t('Irten eta ligako markak kendu','Salir y retirar mis marcas de esta liga')}</button></details>}
      </>}
      <button onClick={()=>act(async()=>{const {error}=await client().auth.signOut({scope:'local'});if(error)throw error;})}>{t('Saioa itxi','Cerrar sesión')}</button>
    </>}
    </fieldset>
  </section>;
}
