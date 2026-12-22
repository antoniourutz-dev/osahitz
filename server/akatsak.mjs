import {createHmac,randomBytes,randomInt} from 'node:crypto';
import {secret,url} from './club.mjs';

// Each question targets only the quoted text, even when the rest of the sign needs editing.
const bank={
  'kartela-001.webp':[
    ['Osasun-zerbitzuaz ari gara. «Atentzioa» al da hemen hitzik egokiena?',false,'Emakumearentzako arreta','Osasun-zerbitzua adierazteko, «arreta» erabiltzen dugu. «Atentzioa» beste testuinguru batzuetan ere erabiltzen da.']
  ],
  'kartela-002.webp':[
    ['Ondo idatzita dago «4. KONSULTA»?',false,'4. KONTSULTA','Euskaraz «kontsulta» idazten da, ts-rekin.'],
    ['Ordena adierazteko, ondo dago 4 zenbakiaren ondoko puntua?',true,'4. kontsulta','Puntuak ordinala adierazten du. «Laugarren kontsulta» irakurtzen da.']
  ],
  'kartela-003.webp':[
    ['Zuzena da «Medikua deituko dizu»?',false,'Medikuak deituko dizu zure txanda iristen denean.','Nork deituko dizu? Medikuak. Esaldi honetan -k behar da.'],
    ['Ondo idatzita dago «Mesedez, itxaron hemen»?',true,'Mesedez, itxaron hemen.','«Mesedez» hitz bakarra da eta koma egokia da hemen.']
  ],
  'kartela-004.webp':[
    ['Bat datoz «ezazu» eta «eskuak»?',false,'Garbitu itzazu eskuak urarekin eta xaboiarekin.','Eskuak pluralean dago. Konparatu «garbitu ezazu eskua» eta «garbitu itzazu eskuak».'],
    ['Ondo idatzita dago «urarekin eta xaboiarekin»?',true,'Urarekin eta xaboiarekin','Bi hitzek -rekin daramate. Garbitzeko zer erabiltzen den adierazten dute.']
  ]
};
function options(name){
  if(Object.hasOwn(bank,name))return bank[name];
  const match=/^[a-z0-9-]+__(ondo|oker)(?:__([a-z0-9ñü_-]+))?\.(webp|png|jpe?g)$/i.exec(name);
  if(!match)return [];
  const valid=match[1].toLowerCase()==='ondo';
  const phrase=match[2]?.replace(/[_-]+/g,' ').trim();
  if(!valid&&!phrase)return [];
  return [['Ondo idatzita dago kartela?',valid,phrase||'',valid?'Kartela zuzen idatzita dago.':'Begiratu nola idazten den zuzen.']];
}
export async function readSign(name){
  const r=await fetch(url+'/functions/v1/osahitz-akatsak',{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json','x-osahitz-gateway':secret},body:JSON.stringify({name})});
  if(!r.ok)throw Error('signs');
  return r;
}
let cache,expires=0;
export function files(){
  if(!cache||Date.now()>expires){
    expires=Date.now()+60000;
    cache=readSign().then(r=>r.json()).then(list=>list.filter(name=>options(name).length)).catch(err=>{cache=null;throw err;});
  }
  return cache;
}
function shuffle(a){
  for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
const tag=(name,i,salt)=>createHmac('sha256',secret).update('akatsak/'+salt+'/'+i+'/'+name).digest('hex').slice(0,32);
export function draw(list){
  const names=shuffle([...new Set(list)].filter(n=>options(n).length)).slice(0,5);
  const target=Math.floor(names.length/2);
  let yes=0;
  const pool=names.map(name=>({name,items:options(name)})).sort((a,b)=>a.items.length-b.items.length);
  return shuffle(pool.map(({name,items})=>{
    const i=Math.max(0,items.findIndex(o=>o[1]===(yes<target)));
    const [question,valid]=items[i];
    if(valid)yes++;
    const salt=randomBytes(12).toString('hex');
    return {id:salt+tag(name,i,salt),question};
  }));
}
export function find(list,id){
  if(typeof id!=='string'||!/^[a-f0-9]{56}$/.test(id))return;
  const salt=id.slice(0,24);
  for(const name of list){
    for(const [i,[,valid,correct,why]] of options(name).entries()){
      if(tag(name,i,salt)===id.slice(24))return {name,valid,correct,why};
    }
  }
}
