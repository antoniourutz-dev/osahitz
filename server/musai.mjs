import {createHmac,randomBytes,randomInt} from 'node:crypto';
import {secret,url} from './club.mjs';
const meanings={
  "ahoa": "boca",
  "apositua": "apósito",
  "ariketa-fisikoa": "ejercicio físico",
  "arteria": "arteria",
  "aurpegia": "cara",
  "azala": "piel",
  "azkazala": "uña",
  "bakterioa": "bacteria",
  "barea": "bazo",
  "baskula": "báscula",
  "begia": "ojo",
  "behazun-maskuria": "vesícula biliar",
  "bekaina": "ceja",
  "belarria": "oreja",
  "belauna": "rodilla",
  "benda": "venda",
  "besoa": "brazo",
  "betazala": "párpado",
  "bihotza": "corazón",
  "birikak": "pulmones",
  "birusa": "virus",
  "bisturia": "bisturí",
  "bizkarra": "espalda",
  "bizkarrezurra": "columna vertebral",
  "bularra": "pecho",
  "burua": "cabeza",
  "desinfektatzailea": "desinfectante",
  "diafragma": "diafragma",
  "eguzki-krema": "crema solar",
  "ekografia": "ecografía",
  "elektrokardiograma": "electrocardiograma",
  "erradiografia": "radiografía",
  "eskua": "mano",
  "eskularruak": "guantes",
  "eskumuturra": "muñeca",
  "esparatrapua": "esparadrapo",
  "estetoskopioa": "estetoscopio",
  "ezpainak": "labios",
  "femurra": "fémur",
  "garezurra": "cráneo",
  "garuna": "cerebro",
  "gasa": "gasa",
  "gel-hidroalkoholikoa": "gel hidroalcohólico",
  "genea": "gen",
  "gibela": "hígado",
  "giharra": "músculo",
  "giltzadura": "articulación",
  "giltzurruna": "riñón",
  "glukometroa": "glucómetro",
  "guraizeak": "tijeras",
  "gurpil-aulkia": "silla de ruedas",
  "hanka": "pierna",
  "hatza": "dedo",
  "hesteak": "intestinos",
  "hestegorria": "esófago",
  "hezurra": "hueso",
  "hortza": "diente",
  "hortzetako-eskuila": "cepillo de dientes",
  "hortzetako-pasta": "pasta de dientes",
  "ilea": "pelo",
  "inhalagailua": "inhalador",
  "jarabea": "jarabe",
  "kapsula": "cápsula",
  "kartilagoa": "cartílago",
  "kateterra": "catéter",
  "kokotsa": "barbilla",
  "kopeta": "frente",
  "lepauztaia": "clavícula",
  "lepoa": "cuello",
  "loa": "sueño",
  "masaila": "mejilla",
  "maskara": "mascarilla",
  "maskuria": "vejiga",
  "mikroskopioa": "microscopio",
  "mingaina": "lengua",
  "muletak": "muletas",
  "nerbioa": "nervio",
  "obulutegiak": "ovarios",
  "odol-lagina": "muestra de sangre",
  "odola": "sangre",
  "oftalmoskopioa": "oftalmoscopio",
  "ohe-klinikoa": "cama clínica",
  "oina": "pie",
  "orkatila": "tobillo",
  "otoskopioa": "otoscopio",
  "oxigeno-maskara": "mascarilla de oxígeno",
  "pankrea": "páncreas",
  "pelbisa": "pelvis",
  "pilula": "pastilla",
  "pintzak": "pinzas",
  "pomada": "pomada",
  "probeta": "probeta",
  "prostata": "próstata",
  "pultsioximetroa": "pulsioxímetro",
  "sabela": "vientre",
  "saihetsak": "costillas",
  "sendagaia": "medicamento",
  "serum-poltsa": "bolsa de suero",
  "sorbalda": "hombro",
  "sudurra": "nariz",
  "tendoia": "tendón",
  "tensiometroa": "tensiómetro",
  "termometroa": "termómetro",
  "tiroidea": "tiroides",
  "trakea": "tráquea",
  "txertoa": "vacuna",
  "ukondoa": "codo",
  "umetokia": "útero",
  "ura": "agua",
  "urdaila": "estómago",
  "xaboia": "jabón",
  "xiringa": "jeringa",
  "zaina": "vena",
  "zelula": "célula",
  "zilborra": "ombligo"
};
const areas={
  care:'apositua ariketa-fisikoa benda desinfektatzailea eguzki-krema eskularruak esparatrapua gasa gel-hidroalkoholikoa hortzetako-eskuila hortzetako-pasta loa maskara xaboia',
  equipment:'baskula bisturia estetoskopioa glukometroa guraizeak gurpil-aulkia inhalagailua kateterra mikroskopioa muletak oftalmoskopioa ohe-klinikoa otoskopioa oxigeno-maskara pintzak probeta pultsioximetroa serum-poltsa tensiometroa termometroa xiringa',
  diagnosis:'ekografia elektrokardiograma erradiografia odol-lagina',
  medication:'jarabea kapsula pilula pomada sendagaia txertoa ura',
  symptoms:'bakterioa birusa'
};
export async function musaiRead(name){
  const res=await fetch(url+'/functions/v1/osahitz-musai',{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json','x-osahitz-gateway':secret},body:JSON.stringify({name})});
  if(!res.ok)throw Error('musai-'+res.status);
  return res;
}
let cache,expires=0;
export async function names(){
  if(!cache||Date.now()>expires){
    expires=Date.now()+120000;
    cache=musaiRead().then(r=>r.json()).then(list=>{
      if(!Array.isArray(list)||!list.length)throw Error('musai-empty');
      return list.filter(n=>/^[a-z0-9ñü_-]+\.webp$/i.test(n));
    }).catch(e=>{cache=null;throw e;});
  }
  return cache;
}
const tag=(name,salt)=>createHmac('sha256',secret).update('musai/'+salt+'/'+name).digest('hex').slice(0,32);
export function token(name,mode){
  const salt=mode+randomBytes(12).toString('hex');
  return salt+tag(name,salt);
}
export function lookup(files,id){
  if(typeof id!=='string'||!/^[dfg][a-f0-9]{56}$/.test(id))return;
  const salt=id.slice(0,25);
  return files.find(n=>tag(n,salt)===id.slice(25));
}
const label=name=>name.slice(0,-5).toLowerCase().replace(/[-_]+/g,' ');
const path=id=>'/api/musai?image='+id;
export function dictionary(files,mode='d'){
  return files.map(name=>{
    const term=name.slice(0,-5),eu=label(name),id='musai:'+tag(name,'index');
    const group=Object.keys(areas).find(k=>areas[k].split(' ').includes(term))||'anatomy';
    return {id,group,code:id,eu,es:meanings[term]||'',src:path(token(name,mode)),sha:'',sourceTitle:'Musai',
      answers:[eu],accepted:[eu],alternatives:[],practice:true};
  });
}
function shuffle(items){
  for(let i=items.length-1;i>0;i--){const j=randomInt(i+1);[items[i],items[j]]=[items[j],items[i]];}
  return items;
}
export function freePairs(files){
  const picked=shuffle([...new Map(files.map(n=>[label(n),n])).values()]).slice(0,6);
  if(picked.length<2)throw Error('musai-empty');
  return {images:picked.map(n=>path(token(n,'f'))),words:shuffle(picked.map(label))};
}
export function checkPair(files,id,word){
  const file=lookup(files,id);
  return !!file&&id.startsWith('f')&&label(file)===word;
}
