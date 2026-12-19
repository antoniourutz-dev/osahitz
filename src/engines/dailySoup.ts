import {createSeededRng,shuffleDeterministic} from './prng';

export type SoupSource={terms:{code:string;eu:string;entry_type?:string}[];missed?:string[]};
export type Soup={size:number;letters:string[];words:string[];diagonals?:boolean};

// Check the original spelling, before uppercasing for the grid. Some
// abbreviations (e.g. PACS, RIS, DICOM) are catalogued as nouns.
export function isSoupWord(raw:string,type=''){
  const word=raw.trim().normalize('NFC');
  return /^[A-Za-zÑñ][a-zñ]{2,6}$/.test(word)
    && /[aeiou]/i.test(word)
    && !/laburdur|sigla|akronim|acr[oó]nim|abrevia|abbrev|acronym/i.test(type)
    && !/^(hta|gib|hies|pacs|ris|dicom)$/i.test(word);
}

export function line(size:number,a:number,b:number):number[]{
  if(!Number.isInteger(size)||size<1||![a,b].every(i=>Number.isInteger(i)&&i>=0&&i<size*size))return [];
  const start=Math.min(a,b),end=Math.max(a,b);
  const dy=Math.floor(end/size)-Math.floor(start/size),dx=end%size-start%size;
  if(dx&&dy&&Math.abs(dx)!==dy)return [];
  const step=Math.sign(dy)*size+Math.sign(dx);
  return Array.from({length:1+Math.max(dy,Math.abs(dx))},(_,i)=>start+i*step);
}

export function matchSoup(board:Soup,a:number,b:number){
  const path=line(board.size,a,b);
  if(board.diagonals===false&&path.length>1&&![1,board.size].includes(path[1]-path[0]))return null;
  const word=path.map(i=>board.letters[i]).join('');
  return board.words.includes(word)?{word,path}:null;
}

function placements(size:number,length:number,axis:number){
  const paths:number[][]=[];
  const steps=axis===0?[1]:axis===1?[size]:[size-1,size+1];
  for(const step of steps)for(let i=0;i<size*size;i++){
    const path=line(size,i,i+step*(length-1));
    if(path.length===length&&path[1]-path[0]===step)paths.push(path);
  }
  return paths;
}

// Try compatible crossings before changing words. A full row and a full
// column with no common letter cannot both fit on a six-cell board.
function layout(words:string[],size:number,diagonals:boolean,rng:()=>number){
  const axes=diagonals?[0,1,2]:[0,1];
  const orders=diagonals?[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]:[[0,1],[1,0]];
  const options=words.map(w=>axes.map(axis=>shuffleDeterministic(placements(size,w.length,axis),rng)));
  for(const order of shuffleDeterministic(orders,rng)){
    const letters=Array<string>(size*size).fill('');
    function place(k:number):boolean{
      if(k===words.length)return true;
      const word=words[k];
      const axis=order[k%order.length];
      for(const path of options[k][axis]){
        if(path.some((i,j)=>letters[i]&&letters[i]!==word[j]))continue;
        const empty=path.filter(i=>!letters[i]);
        path.forEach((i,j)=>letters[i]=word[j]);
        if(place(k+1))return true;
        empty.forEach(i=>letters[i]='');
      }
      return false;
    }
    if(place(0))return letters;
  }
  return null;
}

export function dailySoup(day:string,{terms,missed=[]}:SoupSource,count?:number,diagonals=true):Soup|null{
  const rng=createSeededRng('letra-zopa-v2-'+day);
  const ranked=shuffleDeterministic(terms.filter(t=>isSoupWord(t.eu,t.entry_type)),rng)
    .sort((a,b)=>Number(missed.includes(b.code))-Number(missed.includes(a.code)));
  const pool=[...new Set(ranked.map(t=>t.eu.trim().normalize('NFC').toUpperCase()))];
  const words=pool.slice(0,Math.min(4,count??(2+Math.floor(rng()*3))));
  if(words.length<2)return null;
  let size=Math.max(6,...words.map(w=>w.length));
  let letters=layout(words,size,diagonals,rng);
  // Preserve the first (priority review) word and prefer a compact board.
  for(let k=words.length-1;k>0&&!letters;k--){
    const short=pool.find(w=>w.length<=4&&!words.includes(w));
    if(!short)break;
    words[k]=short;
    letters=layout(words,size,diagonals,rng);
  }
  // Tiny custom corpora may only contain mutually incompatible long words.
  if(!letters)letters=layout(words,size+=2,diagonals,rng);
  if(!letters)return null;
  const alphabet='AEIOUBDGKLMNPRSTXZ';
  return {words,size,diagonals,letters:letters.map(ch=>ch||alphabet[Math.floor(rng()*alphabet.length)])};
}

// The board is also used by the server, hints and review. Keep canonical
// endpoints even when the player starts at the last letter.
export function soupPaths(board:Soup){
  return Object.fromEntries(board.words.map(word=>[word,(board.diagonals===false?[0,1]:[0,1,2]).flatMap(axis=>
    placements(board.size,word.length,axis)
      .filter(path=>path.every((cell,j)=>board.letters[cell]===word[j]))
      .map(path=>path[0]+'-'+path.at(-1))
  )])) as Record<string,string[]>;
}
