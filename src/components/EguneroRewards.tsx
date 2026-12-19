import {useState} from 'react';
import {Download,LockKeyhole} from 'lucide-react';
import type {UILang} from '../types/osasun';
import {roundLabels,roundLimit,timeLabel,totalEguneroScore,type EguneroSession} from '../storage/egunero';

type Stats={completed:number;best:number};
export function stamps({completed,best}:Stats){
  return ([
    ['heart-organ','Bihotza','Corazón',1],['ear','Belarria','Oído',3],
    ['lungs','Birikak','Pulmones',7],['eye','Begia','Ojo',14],
    ['blood-drop','Odola','Sangre',30],['dna','DNA','ADN',0],
  ] as const).map(([icon,eu,es,days])=>({icon,eu,es,days,earned:days?completed>=days:best>=90}));
}

export function Collection({stats,lang,compact}:{stats:Stats;lang:UILang;compact?:boolean}){
  const list=stamps(stats),eu=lang==='eu';
  return <details className="eg-recall text-left" open={!compact}>
    <summary>{eu?'Nire bilduma':'Mi colección'} · {list.filter(x=>x.earned).length}/6</summary>
    <div className="eg-stamps">{list.map(s=><div key={s.icon} data-earned={s.earned}>
      <span>{s.earned?<img width="38" height="38" alt="" src={'/iruditegia/healthicons/outline/body/'+s.icon+'.svg'}/>:<LockKeyhole size={21}/>}</span>
      <strong>{eu?s.eu:s.es}</strong>
      <small>{s.earned?(eu?'Lortuta':'Conseguido'):s.days?s.days+(eu?' egun':' días'):'90/100'}</small>
    </div>)}</div>
  </details>;
}

export function ResultImage({session,lang,streak}:{session:EguneroSession;lang:UILang;streak:number}){
  const [failed,setFailed]=useState(false);
  const eu=lang==='eu';
  const download=()=>{
    setFailed(false);
    try{
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=1080;
      const ctx=canvas.getContext('2d');
      if(!ctx)throw Error();
      const ink='#07383e',lime='#ddfb91',white='#f6faf8';
      const label=(text:string,x:number,y:number,size:number,color=white)=>{
        ctx.fillStyle=color;ctx.font='bold '+size+'px sans-serif';ctx.fillText(text,x,y);
      };
      ctx.fillStyle=ink;ctx.fillRect(0,0,1080,1080);
      label('OSAHITZ',72,107,60,lime);label(session.date,762,107,36);
      ctx.strokeStyle='#4aa398';ctx.lineWidth=7;ctx.lineJoin='round';
      ctx.beginPath();ctx.moveTo(0,195);ctx.lineTo(710,195);ctx.lineTo(753,140);
      ctx.lineTo(804,282);ctx.lineTo(854,165);ctx.lineTo(890,195);ctx.lineTo(1080,195);ctx.stroke();
      label(eu?'Eguneko erronka · Egunero':'Reto diario · Egunero',72,344,52);
      label(String(totalEguneroScore(session)),56,611,258,lime);label('/ 100',565,608,74);
      if(session.elapsedSeconds!==undefined)label(timeLabel(session.elapsedSeconds),785,608,52,lime);
      session.scores.forEach((v,i)=>{
        const step=950/session.scores.length,x=72+i*step;
        ctx.fillStyle=v===roundLimit(session)?lime:v?'#ffbf95':'#d5e5e3';ctx.fillRect(x,705,step-12,150);
        label(roundLabels(session)[i],x+10,756,24,ink);
        label(v+' / '+roundLimit(session),x+14,821,38,ink);
      });
      label((eu?'Bolada':'Racha')+'  ·  '+streak+(eu?' egun':streak===1?' día':' días'),72,975,36);
      label('osahitz.vercel.app',649,975,36,lime);
      const a=document.createElement('a');
      a.download='Osahitz-'+session.date+'.png';a.href=canvas.toDataURL('image/png');
      a.click();
    }catch{setFailed(true);}
  };
  return <div><button className="eg-download" onClick={download} type="button"><Download size={17}/>{eu?'Gorde txartela':'Guardar tarjeta'} · PNG</button>
    {failed&&<p role="status">{eu?'Kopiatu emaitzaren testua.':'Puedes copiar el resultado como texto.'}</p>}</div>;
}
