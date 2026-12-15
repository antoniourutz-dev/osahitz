import {Snowflake} from 'lucide-react';
import type {Extra} from '../data/quickMeta';
export function ExtraArt({kind}:{kind:Extra}){
  return <span aria-hidden="true" className={'extra-art '+kind}>
    {kind==='soup'?<span className="soup-print">{[...'LAZIBEGIOHMAKURA'].map((l,i)=><b key={i} data-lit={i>=4&&i<8||undefined}>{l}</b>)}</span>
      :<><b>2</b><span>+</span><i><Snowflake size={35} strokeWidth={2}/></i></>}
  </span>;
}
