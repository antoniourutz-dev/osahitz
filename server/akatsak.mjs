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

// Text alternatives for new clients. Each pair stays stable by key so a
// player can return to a signed question after an app update.
const notices=[
  ['harrera','Harrera','Erakutsi osasun-txartela.','Erakutzi osasun-txartela.','Aditza «erakutsi» da. Amaieran ts idazten da.'],
  ['ordua','Hitzorduak','Kontsulta hamarretan hasiko da.','Kontsulta hamarretan hasiko dira.','Kontsulta bakarra denez, «hasiko da» dagokio.'],
  ['laginak','Laborategia','Ekarri dituzun laginak hemen utzi.','Ekarri duzun laginak hemen utzi.','Lagin bat ekarri baduzu, «ekarri duzun lagina». Bat baino gehiago badira, «ekarri dituzun laginak».'],
  ['mezua','Jakinarazpenak','Erizainak mezua bidaliko dizu.','Erizaina mezua bidaliko dizu.','Nork bidaliko dizu mezua? Erizainak. Egileak -k marka behar du.'],
  ['bisitak','Bisitak','Bisitak amaitu dira.','Bisitak amaitu da.','«Bisitak» plurala da. Aditz laguntzailea ere pluralean doa.'],
  ['irteera','Irteera','Itxi atea, mesedez.','Itxi atea, mese dez.','«Mesedez» hitz bakarra da.'],
  ['deiak','Telefono bidezko arreta','Deitu osasun-zentrora.','Deitu osasun-zentruara.','Euskara batuan «zentro» da. Nora? Zentrora.'],
  ['datuak','Administrazioa','Zure datuak aldatu dira?','Zure datuak aldatu da?','«Datuak» plurala da. Horregatik, «aldatu dira» behar da.'],
  ['txanda','Itxarongela','Itxaron zure txanda iritsi arte.','Itxaron zure txanda iritsi harte.','Denbora-muga adierazteko «arte» erabiltzen da, hasierako h-rik gabe.'],
  ['agiriak','Agiriak','Txostena hemen jaso dezakezu.','Txostena hemen jaso ditzakezu.','«Txostena» singularra da. «Txostenak» balira, «jaso ditzakezu» erabiliko genuke.'],
  ['ordezkoa','Hitzorduak','Ezin bazara etorri, abisatu.','Ezin ba zara etorri, abisatu.','Baldintzazko ba- aditzari lotuta idazten da.'],
  ['igogailua','Solairuak','Pediatria bigarren solairuan dago.','Pediatria bigarren solairuan daude.','Pediatria zerbitzu bakarra da. Kokapena adierazteko «dago» dagokio.']
];
export function newRound(files){
  const cards=draw(files);
  const variants=shuffle([0,0,1,1]);
  const extra=shuffle([...notices]).slice(0,variants.length).map(([name,heading,good,bad],n)=>{
    const salt=randomBytes(12).toString('hex'),i=variants[n];
    const text=i?bad:good;
    return {id:salt+tag('notice-v1/'+name,i,salt),notice:{heading,text},question:'Ondo idatzita dago oharra?'};
  });
  return shuffle([...cards,...extra]);
}
export function lookupNotice(id){
  if(typeof id!=='string'||!/^[a-f0-9]{56}$/.test(id))return;
  const salt=id.slice(0,24);
  for(const [name,,correct,,why] of notices){
    for(const i of [0,1]){
      if(tag('notice-v1/'+name,i,salt)===id.slice(24)){
        return {valid:i===0,correct,why};
      }
    }
  }
}
