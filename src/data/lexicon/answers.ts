import type {OsasunEntry} from '../../types/osasun';
import forms from './variants.json';

const alternatives=new Map(forms.map(([code,lemma,...rest])=>[code,{lemma,rest}]));
export function variants(entry:Pick<OsasunEntry,'code'|'lemma_eu'>){
  const item=alternatives.get(entry.code);
  return item?.lemma===entry.lemma_eu?item.rest:[];
}
