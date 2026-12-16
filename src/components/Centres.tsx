import {flush,restart} from '../storage/account';
import {useStudio} from './StudioAccess';
import {isFinished} from '../storage/egunero';
import {club} from '../data/clubApi';
import {useEffect,useState,type ReactNode} from 'react';
import {ArrowRight,Building2,Check,Medal,Printer,RefreshCw,Trophy,Users} from 'lucide-react';
import {demo,me,join,standings,submitResult,type Member,type Period,type Standings} from '../data/centres';
import {loadEguneroSession,type EguneroSession} from '../storage/egunero';
import type {AppSection,UILang} from '../types/osasun';
import {SectionHeading} from './ui/SectionHeading';

function message(error:unknown,eu:boolean){
  const messages:Record<string,[string,string]>={
    credentials:['Ezizena edo pasahitza ez da zuzena.','Apodo o contraseña incorrectos.'],
    password:['Erabili 10 karaktere gutxienez.','Usa al menos 10 caracteres.'],
    mismatch:['Pasahitzak ez datoz bat.','Las contraseñas no coinciden.'],
    config:['Zentroen liga konfiguratu gabe dago.','Falta configurar la liga de centros.'],
    alias:['Erabili 2 eta 20 karaktere arteko ezizena.','Elige un apodo de 2 a 20 caracteres con letras, números, espacios o guiones.'],
    cookies:['Gaitu cookieak nabigatzailean.','Activa las cookies para recordar tu sesión.'],
    session:['Saioa amaitu da. Sartu berriro.','Tu sesión ha caducado. Vuelve a entrar.'],
    code:['Begiratu zure zentroko kodea.','Revisa el código de tu centro.'],
    taken:['Beste jokalari batek ezizen hori erabiltzen du. Aukeratu beste bat.','Ese apodo ya lo usa otra persona en Osahitz. Elige otro.'],
    rate:['Itxaron hamar minutu.','Espera diez minutos antes de volver a intentarlo.'],
    disabled:['Zentroa ez dago aktibo.','Este centro ya no está activo.'],
    edition:['Gaurko emaitza bidaltzeko dago.','El reto está guardado en este dispositivo. Falta validar la edición de hoy.'],
    expired:['Eguna amaitu da.','Ha terminado el día de este reto.'],
  };
  return messages[error instanceof Error?error.message:'']?.[eu?0:1]||
    (eu?'Ezin izan da konektatu. Saiatu berriro.':'No se ha podido conectar. Inténtalo de nuevo.');
}
type Nav=(target:AppSection)=>void;
type Props={lang:UILang;section:AppSection;go:Nav;children:ReactNode};
export function CentreGate({section,go,lang,children}:Props){
  const eu=lang==='eu';
  const [login,toggle]=useState(!demo);
  const [postcode,setPostcode]=useState('');

  const [player,setPlayer]=useState<Member|null>();
  const [problem,setProblem]=useState<unknown>();
  const [pending,setPending]=useState(false);
  const [retry,reload]=useState(0);
  useEffect(()=>{
    let live=true;
    me().then(data=>{if(live)setPlayer(data);}).catch(err=>{if(live)setProblem(err);});
    return ()=>{live=false;};
  },[retry]);
  if(player===undefined)return <div role="status" className="q-panel">{problem?
    <><p>{message(problem,eu)}</p><button className="q-link" onClick={()=>{setProblem(null);reload(retry+1);}}>{eu?'Saiatu berriro':'Reintentar'}</button></>:
    eu?'Zentroa bilatzen…':'Consultando tu centro…'}</div>;
  if(!player)return <section className="centre-join">
    <div className="club-intro">
      <span className="club-emblem"><Trophy size={38}/></span>
      <p>OSAHITZ · VITORIA-GASTEIZ</p>
      <h1>{eu?'Zure zentroarekin jokatu':'Juega con tu centro'}</h1>
      <p>{eu?'Bost proba egunean. Entrenatu nahi adina aldiz.':'Cinco pruebas al día. Entrena tantas veces como quieras.'}</p>
    </div>
    <form className="club-form" onSubmit={async e=>{
      e.preventDefault();if(pending)return;
      const fields=new FormData(e.currentTarget);
      setPending(true);setProblem(null);
      try{
        const alias=String(fields.get('alias')).trim(),password=String(fields.get('password'));
        if(login){
          await club('login',{alias,password});
          if(!await me())throw Error('cookies');
        }else{
          if(!demo&&password!==fields.get('repeat'))throw Error('mismatch');
          const profile=await join(postcode,alias,password);
          if(demo){setPlayer(profile);return;}
        }
        restart();
      }
      catch(err){setProblem(err);}finally{setPending(false);}
    }}>
      <h2>{login?'Hasi saioa':'Sortu kontua'}</h2>
      {!demo&&<button type="button" className="q-link" onClick={()=>{toggle(!login);setProblem(null);}}>
        {login?'Lehen aldia? Sortu kontua':'Baduzu kontua? Hasi saioa'}
      </button>}
      {login?<p>Beste gailu batean hasi bazara, erabili zure ezizena eta pasahitza. Pasahitzik ez baduzu, ukitu zure ezizena jatorrizko gailuan.</p>:<>
      <p>{eu?'Zure ezizena eta zentroa sailkapenean agertuko dira. Nabigatzaile honetan gordeko dugu saioa.':'Tu apodo y tu centro serán visibles en la liga. Este navegador recordará tu sesión.'}</p>
      {demo&&<div className="demo-code">{eu?'Tokiko proba. Adibidea':'Prueba local. Ejemplo'} <b>OZA-000</b></div>}
      <label>{eu?'Zentroko kodea':'Código del centro'}
        <input required name="centre" autoCapitalize="characters" maxLength={8} autoComplete="off" spellCheck={false} value={postcode}
          onChange={e=>{setPostcode(e.target.value.toUpperCase());setProblem(null);}} placeholder="ABC-000"/></label>
      <small>{eu?'Zure zentroko hiru letrak eta hiru zenbakiak.':'Las tres letras y las tres cifras que te ha dado tu centro.'}</small>
      </>}
      <label>{eu?'Ezizena':'Apodo'}
        <input required name="alias" minLength={2} maxLength={20} autoComplete="username" placeholder={eu?'Adibidez, Lur':'Por ejemplo, Lur'}/></label>
      {!demo&&<PassFields login={login}/>}
      {!login&&<><small>{eu?'Ezizen bakarra Osahitz osoan · 2–20 karaktere.':'Apodo único en todo Osahitz · 2–20 caracteres.'}</small>
      <small>{eu?'Ez erabili benetako izenik edo pazienteen daturik.':'Evita nombres reales y datos de pacientes.'}</small></>}
      {!!problem&&<p role="alert">{message(problem,eu)}</p>}
      <button className="q-primary" disabled={pending}>{pending?'…':eu?'Sartu':'Entrar'} <ArrowRight size={17}/></button>
      <button type="button" className="q-link" onClick={()=>go('home')}>{eu?'Hasierara itzuli':'Volver a inicio'}</button>
    </form>
  </section>;
  if(section==='league')return <League player={player} eu={eu} go={go}/>;
  if(section==='daily'&&player.score!==null&&!isFinished(loadEguneroSession(player.today))){
    return <section className="q-panel"><h1>{eu?'Gaurko erronka eginda':'Ya has completado el reto de hoy'}</h1>
      <h2>{player.score}/100</h2><button className="q-primary" onClick={()=>go('league')}>{eu?'Sailkapena':'Ver clasificación'}</button></section>;
  }
  return <>{children}</>;
}

export function SubmitDaily({session,eu,open}:{session:EguneroSession;eu:boolean;open:()=>void}){
  const [score,setScore]=useState<number|null>(null);
  const [error,fail]=useState<unknown>();
  const [attempt,again]=useState(0);
  useEffect(()=>{
    let live=true;
    submitResult(session).then(n=>{if(live)setScore(n);}).catch(e=>{if(live)fail(e);});
    return ()=>{live=false;};
  },[session,attempt]);
  return <div className="daily-link"><p role="status">{error?message(error,eu):score===null?(eu?'Gordetzen…':'Guardando…'):
    (demo?(eu?'Tokiko proba':'Prueba local'):(eu?'Ligako emaitza':'Resultado en la liga'))+' · '+score+'/100'}</p>
    {!!error&&<button type="button" className="q-link" onClick={()=>{fail(null);again(attempt+1);}}>{eu?'Berriz bidali':'Reintentar envío'}</button>}
    <button className="q-primary" onClick={open}><Trophy size={18}/>{eu?'Sailkapena ikusi':'Ver clasificación'}</button>
  </div>;
}

function PassFields({login=false}:{login?:boolean}){
  return <>
    <label>Pasahitza<input required type="password" name="password" autoComplete={login?'current-password':'new-password'} minLength={10} maxLength={128}/></label>
    {!login&&<><small>10 karaktere gutxienez</small><label>Errepikatu pasahitza<input required type="password" name="repeat" autoComplete="new-password" minLength={10} maxLength={128}/></label></>}
  </>;
}
function Access({player}:{player:Member}){
  const [busy,wait]=useState(false),[error,fail]=useState<unknown>();
  return <form className="club-form" onSubmit={async e=>{
    e.preventDefault();if(busy)return;
    const fields=new FormData(e.currentTarget);
    wait(true);fail(null);
    try{
      await flush();
      if(player.hasPassword){
        await club('logout');
      }else{
        const password=fields.get('password');
        if(password!==fields.get('repeat'))throw Error('mismatch');
        if(!(await club<{saved:boolean}>('password',{alias:player.alias,password}))?.saved)throw Error('session');
      }
      restart();
    }catch(err){fail(err);wait(false);}
  }}>
    {player.hasPassword?<p>Beste gailu batean sartzeko, erabili zure ezizena eta pasahitza.</p>:<>
      <h2>Erabili kontua edozein gailutan</h2>
      <p>Sortu pasahitza behin. Zure ezizena, zentroa eta puntuak mantenduko dituzu.</p>
      <PassFields/>
    </>}
    {!!error&&<p role="alert">{message(error,true)}</p>}
    <button className={player.hasPassword?'q-link':'q-primary'} disabled={busy}>{busy?'…':player.hasPassword?'Itxi saioa gailu honetan':'Gorde pasahitza'}</button>
  </form>;
}
function League({player,eu,go}:{player:Member;eu:boolean;go:Nav}){
  const canEdit=useStudio();
  const [period,change]=useState<Period>('week');
  const [mode,show]=useState<'all'|'mine'|'teams'>('all');
  const [data,set]=useState<Standings>();
  const [error,fail]=useState<unknown>();
  const [refresh,reload]=useState(0);
  const [syncIssue,warn]=useState<unknown>();
  const session=loadEguneroSession();
  const finished=player.score!==null||isFinished(session);
  useEffect(()=>{
    let live=true;set(undefined);fail(null);warn(null);
    async function read(){
      const result=loadEguneroSession();
      if(player.score===null&&isFinished(result)){
        try{await submitResult(result);}catch(e){if(live)warn(e);}
      }
      const scores=await standings(player,period);
      if(live)set(scores);
    }
    void read().catch(e=>{if(live)fail(e);});
    return ()=>{live=false;};
  },[player,period,refresh]);
  const rows=data?(mode==='teams'?data.teams:mode==='mine'?data.people.filter(p=>p.local):data.people):[];
  const mine=rows.find(p=>p.mine);
  const position=(row:typeof rows[number])=>mode==='mine'?row.local_position:row.position;
  const format=(score:number)=>score.toLocaleString(eu?'eu-ES':'es-ES',{maximumFractionDigits:1});
  const t=(a:string,b:string)=>eu?a:b;
  return <div className="league-view">
    <SectionHeading section="league" title={t('Gasteizko liga','Liga de Gasteiz')} description={t('Osasun-zentroen arteko sailkapena','Clasificación de centros de salud')}>
      <button type="button" aria-label={t('Eguneratu','Actualizar')} onClick={()=>reload(v=>v+1)}><RefreshCw size={17}/></button>
    </SectionHeading>
    <div className="club-me">
      <span className="club-initial">{player.alias[0].toUpperCase()}</span>
      <div><h2>{player.alias}</h2><p>{player.centre}</p></div>
      {canEdit&&<button type="button" className="q-link" onClick={()=>go('generator')}><Printer aria-hidden="true" size={17}/> Inprimatu eta editatu</button>}
      {mine&&mode==='teams'&&<b>{t('Zure zentroa','Tu centro')} · #{position(mine)}</b>}
      <button className="q-primary" onClick={()=>go(finished?'catalog':'daily')}>{finished?t('Praktikatu','Practicar'):t('Eguneko erronka','Jugar el reto')} <ArrowRight size={16}/></button>
    </div>
    {demo&&<p className="demo-code">{t('Proba lokala. Nabigatzaile honetako emaitzak bakarrik.','Prueba local. Solo se muestran resultados de este navegador.')}</p>}
    {!demo&&<Access player={player}/>}
    <section className="club-board">
      <div className="club-controls">
        <nav className="section-switch" aria-label={t('Sailkapenak','Clasificaciones')}>
          {([['all',t('Orokorra','General'),Medal],['mine',t('Nire zentroa','Mi centro'),Users],['teams',t('Zentroak','Centros'),Building2]] as const).map(([id,title,Icon])=>
            <button type="button" key={id} aria-pressed={mode===id} onClick={()=>show(id)}><Icon size={16}/>{title}</button>)}
        </nav>
        <select aria-label={t('Epea','Periodo')} value={period} onChange={e=>change(e.target.value as Period)}>
          <option value="today">{t('Gaur','Hoy')}</option>
          <option value="week">{t('Azken 7 egunak','Últimos 7 días')}</option>
          <option value="all">{t('Historikoa','Histórico')}</option>
        </select>
      </div>
      {data?.from&&period==='week'&&<small className="club-range">{t('Gaur barne','Hoy incluido')} · {[data.from,data.to].map(d=>d?.slice(5).split('-').reverse().join('/')).join(' – ')}</small>}
      <p>{mode==='teams'?t('Parte hartu duten lankideen puntuen batezbestekoa.','Media de puntos por participante activo durante el periodo.'):
        t('Eguneko lehen emaitza bakarrik. Gehienez 100 puntu egunean.','Solo cuenta el primer resultado del reto. Máximo de 100 puntos al día.')}</p>
      {data&&mode!=='teams'&&mine&&<b className="club-personal">{t('Zure postua','Tu puesto')} · {position(mine)} / {rows.length} · {format(mine.points)} pts</b>}
      {!!syncIssue&&<p role="alert">{message(syncIssue,eu)}</p>}
      {error?<p role="alert">{message(error,eu)}</p>:!data?<p role="status">…</p>:!rows.length?
        <div className="club-empty"><Trophy size={36}/><h2>{t('Oraindik ez dago emaitzarik','Todavía no hay resultados')}</h2>
        <p>{t('Osatu eguneko erronka sailkapenean sartzeko.','Completa el reto diario para aparecer en la clasificación.')}</p></div>:
        <ol className="club-rows">{rows.map((r,i)=><li key={i} data-me={r.mine} data-rank={position(r)}>
          <b>{position(r)}</b><div><strong>{r.alias??r.centre} {r.mine&&<Check size={16} aria-label={t('Zu','Tú')}/>}</strong>
          {data?.from&&period==='week'&&<small className="club-range">{t('Gaur barne','Hoy incluido')} · {[data.from,data.to].map(d=>d?.slice(5).split('-').reverse().join('/')).join(' – ')}</small>}
      <p>{mode==='teams'?r.members+' '+t('parte-hartzaile',r.members===1?'participante':'participantes'):r.centre}</p></div>
          <strong>{format(r.points)} <small>pts</small></strong></li>)}</ol>}
    </section>
    {data&&!demo&&<ClubCheers eu={eu} items={data.cheers||[]} centre={player.centre} refresh={()=>reload(v=>v+1)}/>}
  </div>;
}

export function PlayerBadge({go,player,offline}:{go:()=>void;player?:Member|null;offline:boolean}){
  if(player===undefined&&!offline)return <span className="profile-space"/>;
  const status=offline?'Konexiorik gabe':player?'Konektatuta':'Sartu';
  const label=player?[player.alias,player.centre,status,'Liga'].join(' · '):status;
  return <button type="button" className="profile-link" data-away={offline} onClick={go} aria-label={label} title={label}>
    <span className="profile-avatar" aria-hidden="true">
      {player?player.alias.slice(0,1).toUpperCase():<Users size={18}/>}
      {(player||offline)&&<i/>}
    </span>
    <span className="profile-id">
      <strong>{player?.alias||status}</strong>
      {player&&<small>{offline?status:player.centre}</small>}
    </span>
  </button>;
}
const cheers=[
  ['Aupa, taldea!','¡Vamos, equipo!'],['Eutsi goiari!','¡Seguid así!'],['Bikain ari zarete!','¡Lo estáis haciendo genial!'],
  ['Gaurko erronka eginda!','¡Reto de hoy superado!'],['Zorte on!','¡Buena suerte!'],['Bihar arte!','¡Hasta mañana!']
];
function ClubCheers({eu,items,centre,refresh}:{eu:boolean;items:NonNullable<Standings['cheers']>;centre:string;refresh:()=>void}){
  const [phrase,choose]=useState(0);
  const [busy,wait]=useState(false),[error,warn]=useState('');
  return <section className="club-board greetings">
    <h2>{eu?'Taldeko mezua':'Mensaje para tu equipo'} · {centre}</h2>
    <p>{eu?'Bidali euskarazko animo mezua. Zure azken mezua 24 orduz egongo da ikusgai zentroan.':'Elige una frase en euskera. Solo tu centro verá tu último mensaje durante 24 horas.'}</p>
    <div className="club-controls">
      <select aria-label={eu?'Mezua':'Mensaje'} value={phrase} onChange={e=>choose(Number(e.target.value))}>
        {cheers.map(([label],i)=><option key={i} value={i}>{label}</option>)}
      </select>
      <span lang="es">{cheers[phrase][1]}</span>
      <button className="q-primary" disabled={busy} onClick={async()=>{
        wait(true);warn('');
        try{await club('cheer',{phrase});refresh();}
        catch(e){warn(e instanceof Error&&e.message==='slow'?(eu?'Itxaron 30 segundo.':'Espera 30 segundos entre mensajes.'):message(e,eu));}
        finally{wait(false);}
      }}>{eu?'Bidali':'Enviar al centro'}</button>
    </div>
    {error&&<p role="alert">{error}</p>}
    {items.map(row=><div key={row.alias} className="cheer-line"><b>{row.alias}</b> <span lang="eu">{cheers[row.phrase][0]}</span>
      {!eu&&<small>{cheers[row.phrase][1]}</small>}</div>)}
  </section>;
}
