import {createSeededRng,shuffleDeterministic} from './prng';

export type SoupSource={terms:{code:string;eu:string}[];missed?:string[]};
export type Soup={size:number;letters:string[];words:string[]};

export function line(size:number,a:number,b:number):number[]{
  if(![a,b].every(i=>Number.isInteger(i)&&i>=0&&i<size*size))return [];
  const start=Math.min(a,b),end=Math.max(a,b);
  const step=Math.floor(start/size)===Math.floor(end/size)?1:size;
  if((end-start)%step)return [];
  return Array.from({length:1+(end-start)/step},(_,i)=>start+i*step);
}

export function matchSoup(board:Soup,a:number,b:number){
  const path=line(board.size,a,b);
  const word=path.map(i=>board.letters[i]).join('');
  return board.words.includes(word)?{word,path}:null;
}

export function dailySoup(day:string,{terms,missed=[]}:SoupSource,count?:number):Soup|null{
  const rng=createSeededRng('letra-zopa-v1-'+day);
  const ranked=shuffleDeterministic(terms,rng).sort((a,b)=>Number(missed.includes(b.code))-Number(missed.includes(a.code)));
  const unique=new Set(ranked.map(t=>t.eu.trim().normalize('NFC').toLocaleUpperCase('eu')).filter(w=>/^\p{L}{3,7}$/u.test(w)));
  const words=[...unique].slice(0,count??(2+Math.floor(rng()*3)));
  if(words.length<2)return null;
  const size=Math.max(6,...words.map(w=>w.length));
  const letters=Array<string>(size*size).fill('');
  for(const word of words){
    const paths=letters.flatMap((_,i)=>[1,size].map(step=>line(size,i,i+(word.length-1)*step)))
      .filter(path=>path.length===word.length&&path.every((cell,j)=>!letters[cell]||letters[cell]===word[j]));
    if(!paths.length){
      // A dense combination of long words can rule out every crossing.
      letters.fill('');
      const slots=shuffleDeterministic(Array.from({length:size},(_,i)=>i),rng);
      const vertical=rng()<0.5;
      words.forEach((w,row)=>{
        const offset=Math.floor(rng()*(size-w.length+1));
        [...w].forEach((ch,col)=>{
          letters[vertical?(col+offset)*size+slots[row]:slots[row]*size+col+offset]=ch;
        });
      });
      break;
    }
    const path=paths[Math.floor(rng()*paths.length)];
    path.forEach((cell,j)=>letters[cell]=word[j]);
  }
  const alphabet='AEIOUBDGKLMNPRSTXZ';
  return {words,size,letters:letters.map(ch=>ch||alphabet[Math.floor(rng()*alphabet.length)])};
}

// A filler letter can accidentally create a second valid placement. Credit
// either path, once per word, including selections made in reverse.
export function soupPaths(board:Soup){
  return Object.fromEntries(board.words.map(word=>[word,board.letters.flatMap((_,i)=>
    [1,board.size].flatMap(step=>{
      const end=i+(word.length-1)*step;
      return matchSoup(board,i,end)?.word===word?[`${i}-${end}`]:[];
    })
  )])) as Record<string,string[]>;
}
