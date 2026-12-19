import {OsahitzLogo} from './OsahitzLogo';
import {flush,restart} from '../storage/account';
import {useStudio} from './StudioAccess';
import {isFinished,timeLabel} from '../storage/egunero';
import {club,normalizeJoin} from '../data/clubApi';
import {useEffect,useId,useState,type ReactNode} from 'react';
import {ArrowRight,Building2,Check,Eye,EyeOff,Medal,Printer,RefreshCw,Trophy,Users} from 'lucide-react';
import {demo,me,join,leaveDemo,standings,submitResult,type Member,type Period,type Standings} from '../data/centres';
import {loadEguneroSession} from '../storage/egunero';
import type {AppSection,UILang} from '../types/osasun';
import {SectionHeading} from './ui/SectionHeading';

function message(error:unknown,eu:boolean){
  const messages:Record<string,[string,string]>={
    same:['Aukeratu beste pasahitz bat.','Elige una contraseña distinta de la anterior.'],
    stale:['Eskaera ez dago indarrean. Eguneratu zerrenda.','Solicitud no disponible. Actualiza la lista.'],
    activationInvalid:['Behin-behineko kodea ez da zuzena edo iraungi egin da.','La clave temporal es incorrecta o ha caducado.'],
    setup:['Sortu pasahitza kontua ireki zenuen gailuan. Sarbidea galdu baduzu, jarri harremanetan zure zentroarekin.','Crea la contraseña desde la sesión original. Si la has perdido, contacta con tu centro.'],
    credentials:['Ezizena edo pasahitza ez da zuzena.','Apodo o contraseña incorrectos.'],
    password:['Pasahitzak 6 karaktere izan behar ditu.','La nueva contraseña debe tener 6 caracteres.'],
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
export function AccountEntrance({member}:{member:Member|null}){
  const [eu,setEu]=useState(true);
  return <section className="account-entry" lang={eu?'eu':'es'}>
    <header>
      <span aria-label="Osahitz" role="img"><OsahitzLogo/></span>
      <div role="group" aria-label="Hizkuntza / Idioma">
        <button type="button" aria-pressed={eu} onClick={()=>setEu(true)}>EU</button>
        <button type="button" aria-pressed={!eu} onClick={()=>setEu(false)}>ES</button>
      </div>
    </header>
    <section className="centre-join">
      <div className="club-intro">
        <span className="club-emblem"><Building2 size={34}/></span>
        <p>{eu?'OSASUN-ARLOKO EUSKARA':'EUSKERA SANITARIO'}</p>
        <h1>{eu?'Jokatu zure taldearekin':'Juega con tu equipo'}</h1>
        <p>{eu?'Jarraitu eguneroko erronka mugikorrean edo ordenagailuan.':'Continúa el reto diario desde el móvil o el ordenador.'}</p>
      </div>
      {member?<Access player={member} eu={eu}/>:<SignIn eu={eu}/>}
    </section>
  </section>;
}

function SignIn({eu}:{eu:boolean}){
  const [mode,choose]=useState<'enter'|'new'|'login'>('login');
  const [postcode,setPostcode]=useState('');
  // Keep the temporary code in memory only, never in cookies or local storage.
  const [activation,setActivation]=useState<{alias:string;code:string}|null>(null);
  const [problem,setProblem]=useState<unknown>();
  const [pending,setPending]=useState(false);
  const t=(a:string,b:string)=>eu?a:b;
  const [forgot,setForgot]=useState(false);
  if(forgot)return <Forgot eu={eu} back={()=>{setForgot(false);setProblem(null);}}/>;
  if(activation)return <form key="change" className="club-form" onSubmit={async e=>{
    e.preventDefault();if(pending)return;
    const fields=new FormData(e.currentTarget);
    setPending(true);setProblem(null);
    try{
      const password=fields.get('password');
      if(password!==fields.get('repeat'))throw Error('mismatch');
      await join('',activation.alias,false,password,activation.code);
      setActivation(null);restart();
    }catch(err){
      if(err instanceof Error&&['activationInvalid','credentials','setup'].includes(err.message))setActivation(null);
      setProblem(err);
    }finally{setPending(false);}
  }}>
    <h2>{t('Sortu zure pasahitza','Crea tu contraseña personal')}</h2>
    <p><strong>{activation.alias}</strong> · {t('Jarraitzeko, aukeratu 6 karaktereko pasahitz bat. Behin-behineko kodeak ez du berriro balioko.','Elige 6 caracteres para continuar. Al guardar, la clave temporal dejará de funcionar.')}</p>
    <input type="hidden" name="alias" autoComplete="username" value={activation.alias}/>
    <PassFields eu={eu}/>
    {!!problem&&<p role="alert">{message(problem,eu)}</p>}
    <button className="q-primary" disabled={pending}>{pending?'…':t('Gorde eta sartu','Guardar y entrar')}</button>
    <button className="q-link" type="button" disabled={pending} onClick={()=>{setActivation(null);setProblem(null);}}>{t('Atzera','Volver')}</button>
  </form>;
  return <form key="signin" className="club-form" onSubmit={async e=>{
    e.preventDefault();if(pending)return;
    const fields=new FormData(e.currentTarget);
    setPending(true);setProblem(null);
    try{
      const password=mode==='enter'?undefined:fields.get('password');
      if(mode==='new'&&password!==fields.get('repeat'))throw Error('mismatch');
      await join(mode==='login'?'':postcode,String(fields.get('alias')),mode==='new',password);
      restart();
    }catch(err){
      if(err instanceof Error&&err.message==='changeRequired'&&mode==='login'){
        setActivation({alias:String(fields.get('alias')),code:String(fields.get('password'))});
      }else if(err instanceof Error&&err.message==='new')choose('new');
      else setProblem(err);
    }finally{setPending(false);}
  }} onChange={e=>{
    if(mode==='new'&&e.target instanceof HTMLInputElement&&['alias','centre'].includes(e.target.name))choose('enter');
    setProblem(null);
  }}>
    <div className="account-tabs" role="group" aria-label={t('Sarbidea','Acceso')}>
      <button type="button" disabled={pending} aria-pressed={mode==='login'} onClick={()=>{choose('login');setProblem(null);}}>{t('Hasi saioa','Entrar')}</button>
      <button type="button" disabled={pending} aria-pressed={mode!=='login'} onClick={()=>{choose('enter');setProblem(null);}}>{t('Kontu berria','Crear cuenta')}</button>
    </div>
    {demo&&<div className="demo-code">{t('Proba lokala. Erabili probako datuak soilik.','Prueba local. Usa solo estos datos de prueba.')}<br/><b>OZA-000</b> · <b>Osa123</b></div>}
    {mode!=='login'&&<label>{t('Zentroko kodea','Clave del centro')}
      <input disabled={pending} required name="centre" autoCapitalize="characters" maxLength={8} autoComplete="off" spellCheck={false} value={postcode}
        onChange={e=>setPostcode(e.target.value.toUpperCase())} placeholder="ABC-000"/></label>}
    <label key="alias">{t('Ezizena','Apodo')}
      <input disabled={pending} required name="alias" minLength={2} maxLength={20} autoComplete="username" placeholder={t('Adibidez, Lur','Por ejemplo, Lur')}/></label>
    {mode==='login'&&<small>{t('Behin-behineko kodea baduzu, idatzi pasahitzaren eremuan.','Si tienes una clave temporal, introdúcela en el campo de contraseña.')}</small>}
    {mode==='new'&&<small role="status">{t('Ezizena libre dago. Zure ezizena eta zentroa sailkapenean agertuko dira. Ez erabili pazienteen daturik.','Apodo disponible. Tu apodo y centro aparecerán en la clasificación. Evita datos de pacientes.')}</small>}
    {mode!=='enter'&&<PassFields key={mode} login={mode==='login'} eu={eu}/>}
    {!!problem&&<p role="alert">{message(problem,eu)}</p>}
    <button className="q-primary" disabled={pending}>{pending?'…':mode==='new'?t('Sortu kontua','Crear cuenta'):mode==='login'?t('Sartu','Iniciar sesión'):t('Jarraitu','Continuar')} <ArrowRight size={17}/></button>
    {mode==='login'&&!demo&&<button type="button" disabled={pending} className="q-link" onClick={()=>setForgot(true)}>{t('Pasahitza ahaztu duzu?','¿Has olvidado tu contraseña?')}</button>}
  </form>;
}

export function CentreGate({section,go,lang,children}:Props){
  const eu=lang==='eu';
  const [player,setPlayer]=useState<Member|null>();
  const [problem,setProblem]=useState<unknown>();
  const [retry,reload]=useState(0);
  useEffect(()=>{
    let live=true;
    me().then(data=>{if(live)setPlayer(data);}).catch(err=>{if(live)setProblem(err);});
    return ()=>{live=false;};
  },[retry]);
  if(player===undefined)return <div role="status" className="q-panel">{problem?
    <><p>{message(problem,eu)}</p><button className="q-link" onClick={()=>{setProblem(null);reload(retry+1);}}>{eu?'Saiatu berriro':'Reintentar'}</button></>:
    eu?'Zentroa bilatzen…':'Consultando tu centro…'}</div>;
  if(!player||(!demo&&!player.hasPassword))return <AccountEntrance member={player}/>;
  if(section==='league')return <League player={player} eu={eu} go={go}/>;
  if(section==='daily'&&player.score!==null&&!isFinished(loadEguneroSession(player.today))){
    return <section className="q-panel"><h1>{eu?'Gaurko erronka eginda':'Ya has completado el reto de hoy'}</h1>
      <h2>{player.score}/100</h2><button className="q-primary" onClick={()=>go('league')}>{eu?'Sailkapena':'Ver clasificación'}</button></section>;
  }
  return <>{children}</>;
}

// The last checkpoint already committed the result before the browser got it.
// Request today's table once, then switch between the three rankings locally.
function PlayerTime({seconds}:{seconds?:number|null}){
  if(typeof seconds!=='number'||!Number.isFinite(seconds)||seconds<0)return null;
  return <time className="club-time" dateTime={'PT'+seconds+'S'}> ({timeLabel(seconds)})</time>;
}

export function DailyStandings({eu,open}:{eu:boolean;open:()=>void}){
  const [scores,setScores]=useState<Standings>();
  const [expanded,expand]=useState(false);
  const [mode,show]=useState<'all'|'mine'|'teams'>('all');
  const [failed,fail]=useState(false);
  const [retry,reload]=useState(0);
  const t=(a:string,b:string)=>eu?a:b;
  useEffect(()=>{
    let live=true;
    async function read(){
      if(!demo)return club<Standings>('board',{period:'today'});
      const who=await me();
      if(!who)throw Error('session');
      return standings(who,'today');
    }
    void read().then(data=>{if(live)setScores(data);}).catch(()=>{if(live)fail(true);});
    return ()=>{live=false;};
  },[retry]);
  const rows=!scores?[]:mode==='teams'?scores.teams:mode==='mine'?scores.people.filter(p=>p.local):scores.people;
  const mine=rows.find(p=>p.mine);
  const position=(row:typeof rows[number])=>mode==='mine'?row.local_position:row.position;
  const visible=expanded?rows.slice():rows.slice(0,3);
  if(mine&&!visible.includes(mine))visible.push(mine);
  return <section className="daily-table" data-testid="daily-standings">
    <nav aria-label={t('Sailkapenak','Clasificaciones')}>
      {([['all',t('Orokorra','General')],['mine',t('Nire zentroa','Mi centro')],['teams',t('Zentroak','Centros')]] as const).map(([id,label])=>
        <button key={id} type="button" aria-pressed={mode===id} onClick={()=>{show(id);expand(false);}}>{label}</button>)}
    </nav>
    {failed?<div role="alert">{t('Ezin izan da sailkapena kargatu.','No se pudo cargar la clasificación.')}
      <button className="q-link" onClick={()=>{fail(false);reload(n=>n+1);}}>{t('Saiatu berriro','Reintentar')}</button></div>
      :!scores?<p role="status">{t('Sailkapena kargatzen…','Cargando clasificación…')}</p>
      :!rows.length?<p>{t('Oraindik ez dago emaitzarik.','Todavía no hay resultados.')}</p>
      :<ol className="club-rows" aria-live="polite">{visible.map((row,i)=>
        <li key={i} data-me={row.mine} data-rank={position(row)}>
          <b>{position(row)}</b>
          <div><strong>{row.alias??row.centre} {row.mine&&<Check size={16} aria-label={t('Zu','Tú')}/>}</strong>
            {mode!=='teams'&&<p>{row.centre}</p>}</div>
          <strong>{row.points.toLocaleString(eu?'eu-ES':'es-ES')} <small>pts</small>{mode!=='teams'&&<PlayerTime seconds={row.elapsedSeconds}/>}</strong>
        </li>)}</ol>}
    {rows.length>3&&(expanded||visible.length<rows.length)&&<button type="button" className="q-link" aria-expanded={expanded} onClick={()=>expand(!expanded)}>
      {expanded?t('Gutxiago ikusi','Ver menos'):t('Denak ikusi','Ver todos')+' ('+rows.length+')'}
    </button>}
    <button type="button" className="q-link" onClick={open}>{t('Liga osoa ikusi','Ver la liga completa')} <ArrowRight size={16}/></button>
  </section>;
}

function PasswordInput({eu,login=false,repeat=false}:{eu:boolean;login?:boolean;repeat?:boolean}){
  const [visible,show]=useState(false);
  const id=useId();
  const label=repeat?(eu?'Errepikatu pasahitza':'Repite la contraseña'):(eu?'Pasahitza':'Contraseña');
  const toggle=visible?(eu?'Ezkutatu pasahitza':'Ocultar contraseña'):(eu?'Erakutsi pasahitza':'Mostrar contraseña');
  const Icon=visible?EyeOff:Eye;
  return <div className="club-password">
    <label htmlFor={id}>{label}</label>
    <div>
      <input id={id} autoFocus={!repeat&&!login} required type={visible?'text':'password'} name={repeat?'repeat':'password'}
        autoComplete={login?'current-password':'new-password'} autoCapitalize="none" autoCorrect="off"
        spellCheck={false} minLength={6} maxLength={login?128:6}/>
      <button type="button" aria-controls={id} aria-label={repeat?toggle+(eu?' (berrespena)':' (confirmación)'):toggle}
        title={toggle} onClick={()=>show(v=>!v)}><Icon aria-hidden="true" size={20}/></button>
    </div>
  </div>;
}

function PassFields({login=false,eu}:{login?:boolean;eu:boolean}){
  return <>
    <PasswordInput eu={eu} login={login}/>
    {!login&&<><small>{eu?'6 karaktere':'6 caracteres'}</small><PasswordInput eu={eu} repeat/></>}
  </>;
}
function Access({player,eu}:{player:Member;eu:boolean}){
  const [busy,wait]=useState(false),[error,fail]=useState<unknown>();
  const ready=player.hasPassword;
  return <form className="club-form" onSubmit={async e=>{
    e.preventDefault();if(busy)return;
    const fields=new FormData(e.currentTarget);
    wait(true);fail(null);
    try{
      await flush();
      if(ready){
        if(demo)leaveDemo();
        else await club('logout');
      }else{
        const password=fields.get('password');
        if(password!==fields.get('repeat'))throw Error('mismatch');
        if(!(await club<{saved:boolean}>('password',{alias:player.alias,password}))?.saved)throw Error('session');
      }
      restart();
    }catch(err){fail(err);wait(false);}
  }}>
    {ready?demo?null:<p>{eu?'Beste gailu batean sartzeko, erabili ezizena eta pasahitza.':'En otro dispositivo usa tu apodo y tu contraseña.'}</p>:<>
      <h2>{eu?'Sortu pasahitza':'Crea tu contraseña'}</h2>
      <p><strong>{player.alias}</strong> · {player.centre}</p>
      <p>{eu?'Zure kontua eta puntuak mantenduko dituzu.':'Conservarás tu cuenta y tus puntos.'}</p>
      <PassFields eu={eu}/>
    </>}
    {!!error&&<p role="alert">{message(error,eu)}</p>}
    <button className={ready?'q-link':'q-primary'} disabled={busy}>{busy?'…':ready?(eu?'Itxi saioa gailu honetan':'Salir en este dispositivo'):(eu?'Gorde pasahitza':'Guardar contraseña')}</button>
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
  const finished=!player.testPlayer&&(player.score!==null||isFinished(session));
  useEffect(()=>{
    let live=true;set(undefined);fail(null);warn(null);
    async function read(){
      const result=loadEguneroSession();
      if(!player.testPlayer&&player.score===null&&isFinished(result)){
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
    {!demo&&player.hasPassword&&<Security player={player} eu={eu}/>}
    <Access player={player} eu={eu}/>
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
      {data&&mode!=='teams'&&mine&&<b className="club-personal">{t('Zure postua','Tu puesto')} · {position(mine)} / {rows.length} · {format(mine.points)} pts{period==='today'&&<PlayerTime seconds={mine.elapsedSeconds}/>}</b>}
      {!!syncIssue&&<p role="alert">{message(syncIssue,eu)}</p>}
      {error?<p role="alert">{message(error,eu)}</p>:!data?<p role="status">…</p>:!rows.length?
        <div className="club-empty"><Trophy size={36}/><h2>{t('Oraindik ez dago emaitzarik','Todavía no hay resultados')}</h2>
        <p>{t('Osatu eguneko erronka sailkapenean sartzeko.','Completa el reto diario para aparecer en la clasificación.')}</p></div>:
        <ol className="club-rows">{rows.map((r,i)=><li key={i} data-me={r.mine} data-rank={position(r)}>
          <b>{position(r)}</b><div><strong>{r.alias??r.centre} {r.mine&&<Check size={16} aria-label={t('Zu','Tú')}/>}</strong>
          {data?.from&&period==='week'&&<small className="club-range">{t('Gaur barne','Hoy incluido')} · {[data.from,data.to].map(d=>d?.slice(5).split('-').reverse().join('/')).join(' – ')}</small>}
      <p>{mode==='teams'?r.members+' '+t('parte-hartzaile',r.members===1?'participante':'participantes'):r.centre}</p></div>
          <strong>{format(r.points)} <small>pts</small>{period==='today'&&mode!=='teams'&&<PlayerTime seconds={r.elapsedSeconds}/>}</strong></li>)}</ol>}
    </section>
    {data&&!demo&&!player.testPlayer&&<ClubCheers eu={eu} items={data.cheers||[]} centre={player.centre} refresh={()=>reload(v=>v+1)}/>}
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

function Forgot({eu,back}:{eu:boolean;back:()=>void}){
  const [busy,wait]=useState(false),[done,sent]=useState(false),[error,warn]=useState('');
  const t=(a:string,b:string)=>eu?a:b;
  return <form className="club-form" onSubmit={async e=>{
    e.preventDefault();if(busy||done)return;
    const f=new FormData(e.currentTarget);
    wait(true);warn('');
    try{
      await club('recover',normalizeJoin(String(f.get('centre')),String(f.get('alias'))));
      sent(true);
    }catch(err){warn(message(err,eu));}finally{wait(false);}
  }}>
    <h2>{t('Pasahitza berreskuratu','Recuperar contraseña')}</h2>
    {done?<p role="status">{t('Datuak zuzenak badira, administratzaileak eskaera ikusiko du. Jarri harekin harremanetan zure nortasuna egiaztatzeko. Idatzi 24 orduko kodea pasahitzaren eremuan.','Si los datos coinciden, el administrador verá tu solicitud. Contacta con él para confirmar tu identidad. Introduce el código que te entregue como contraseña en las próximas 24 horas.')}</p>:<>
      <label>{t('Ezizena','Apodo')}<input required name="alias" autoComplete="username" minLength={2} maxLength={20}/></label>
      <label>{t('Zentroaren kodea','Clave del centro')}<input required name="centre" autoComplete="off" maxLength={8} autoCapitalize="characters"/></label>
      {error&&<p role="alert">{error}</p>}
      <button className="q-primary" disabled={busy}>{busy?'…':t('Bidali eskaera','Enviar solicitud')}</button>
    </>}
    <button className="q-link" type="button" disabled={busy} onClick={back}>{t('Itzuli saioa hasteko','Volver al inicio de sesión')}</button>
  </form>;
}

function Security({player,eu}:{player:Member;eu:boolean}){
  const [busy,wait]=useState(false),[done,saved]=useState(false),[error,warn]=useState('');
  const t=(a:string,b:string)=>eu?a:b;
  return <>
    {player.canEdit&&<Requests eu={eu}/>}
    <details className="club-board" onToggle={e=>{if(!e.currentTarget.open){e.currentTarget.querySelector('form')?.reset();saved(false);warn('');}}}>
      <summary style={{cursor:'pointer',fontWeight:700}}>{t('Aldatu pasahitza','Cambiar contraseña')}</summary>
      <form className="club-form" onChange={()=>saved(false)} onSubmit={async e=>{
        e.preventDefault();if(busy)return;
        const form=e.currentTarget,f=new FormData(form);
        wait(true);warn('');saved(false);
        try{
          if(f.get('password')!==f.get('repeat'))throw Error('mismatch');
          const result=await club<{saved:boolean}>('change',{alias:player.alias,current:f.get('current'),password:f.get('password')});
          if(!result?.saved)throw Error('session');
          form.reset();saved(true);
        }catch(err){warn(message(err,eu));}finally{wait(false);}
      }}>
        <input type="hidden" name="alias" value={player.alias} autoComplete="username"/>
        <label>{t('Oraingo pasahitza','Contraseña actual')}<input name="current" type="password" autoComplete="current-password" required minLength={6} maxLength={128}/></label>
        <p>{t('Pasahitz berria · 6 karaktere. Beste gailuetako saioak itxiko dira.','Nueva contraseña de 6 caracteres. Se cerrarán las sesiones de los demás dispositivos.')}</p>
        <PassFields eu={eu}/>
        {error&&<p role="alert">{error}</p>}
        {done&&<p role="status">{t('Pasahitza aldatu da.','Contraseña actualizada.')}</p>}
        <button className="q-primary" disabled={busy}>{busy?'…':t('Gorde pasahitza','Guardar contraseña')}</button>
      </form>
    </details>
  </>;
}

type RecoveryPlayer={alias:string;centre:string;ticket:string|null;requested:string|null;expires:string|null};
type RequestList={centres:string[];players:RecoveryPlayer[]};
function Requests({eu}:{eu:boolean}){
  const [data,setData]=useState<RequestList>(),[centre,filter]=useState('');
  const [busy,wait]=useState(false),[error,warn]=useState(''),[open,show]=useState(false);
  const [issued,setIssued]=useState<{alias:string;code:string}|null>(null);
  const t=(a:string,b:string)=>eu?a:b;
  async function run(action:'requests'|'dismiss'|'issue',row?:RecoveryPlayer){
    if(busy)return;
    if(row&&!window.confirm(row.alias+' · '+row.centre+'\n'+(action==='issue'?
      t('Nortasuna egiaztatu duzu? Sortu behin erabiltzeko kodea?','¿Has comprobado su identidad? ¿Generar un código de un solo uso?'):
      t('Eskaera eta kodea baliogabetu?','¿Anular la solicitud y cualquier código emitido?'))))return;
    wait(true);warn('');
    try{
      if(row){
        const result=await club<{code?:string;saved?:boolean}>(action,{ticket:row.ticket});
        if(result?.code)setIssued({alias:row.alias,code:result.code});
        else if(!result?.saved)throw Error('session');
      }
      const list=await club<RequestList>('requests');
      if(!list?.players)throw Error('session');
      setData(list);
    }catch(err){warn(message(err,eu));}finally{wait(false);}
  }
  useEffect(()=>{void run('requests');},[]);
  useEffect(()=>{
    if(!issued)return;
    const timer=setTimeout(()=>setIssued(null),120000);
    return ()=>clearTimeout(timer);
  },[issued]);
  const rows=data?.players.filter(p=>!centre||p.centre===centre)??[];
  const pending=rows.filter(p=>p.ticket);
  return <section className="club-board">
    <button className="q-link" aria-expanded={open} disabled={busy} onClick={()=>{
      if(!open)void run('requests');else setIssued(null);
      show(!open);
    }}>{t('Administrazioa · Pasahitzak','Administración · Contraseñas')} {data&&'('+data.players.filter(p=>p.ticket&&!p.expires).length+')'} {open?'−':'+'}</button>
    {error&&<p role="alert">{error}</p>}
    {open&&<>
      {issued&&<div role="status" style={{padding:14,background:'#e4f6ed',borderRadius:14,color:'#073d40'}}>
        <strong>{issued.alias} · 24 h</strong>
        <p style={{fontSize:'1.2rem',fontFamily:'monospace',userSelect:'all',overflowWrap:'anywhere'}}>{issued.code}</p>
        <p>{t('Eman kodea pribatuan. Bi minutu barru ezkutatuko da.','Entrégalo en privado. Solo se muestra una vez y se ocultará en dos minutos.')}</p>
        <button className="q-link" onClick={()=>setIssued(null)}>{t('Ezkutatu','Ocultar')}</button>
      </div>}
      <div className="club-controls">
        <select style={{maxWidth:'100%'}} value={centre} aria-label={t('Zentroa','Centro')} onChange={e=>filter(e.target.value)}>
          <option value="">{t('Zentro guztiak','Todos los centros')}</option>
          {data?.centres.map(c=><option key={c}>{c}</option>)}
        </select>
        <button className="q-link" disabled={busy} onClick={()=>run('requests')}>{busy?'…':t('Eguneratu','Actualizar solicitudes')}</button>
      </div>
      {!busy&&data&&!pending.length&&<p>{t('Ez dago eskaerarik.','Sin solicitudes.')}</p>}
      {pending.map(row=><article key={row.ticket} style={{paddingBlock:12,borderTop:'1px solid #dae4df'}}>
        <strong>{row.alias} · {row.centre}</strong>
        <p>{row.expires?t('Kodea iraungiko da','El código caduca el'):t('Eskaera','Solicitud')} {new Date(row.expires||row.requested||'').toLocaleString(eu?'eu-ES':'es-ES')}</p>
        {!row.expires&&<button className="q-primary" disabled={busy||!!issued} onClick={()=>run('issue',row)}>{t('Sortu kodea','Generar código')}</button>}
        <button className="q-link" disabled={busy||!!issued} onClick={()=>run('dismiss',row)}>{row.expires?t('Baliogabetu kodea','Revocar código'):t('Baztertu','Descartar')}</button>
      </article>)}
      <details><summary>{t('Jokalariak','Jugadores')} ({rows.length})</summary>
        {rows.map(p=><p key={p.alias}><strong>{p.alias}</strong> · {p.centre}</p>)}
      </details>
    </>}
  </section>;
}
