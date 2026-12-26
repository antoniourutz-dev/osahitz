import {normalizeAnswer} from '../../engines/prng';
import type {OsasunEntry,RoscoSlot} from '../../types/osasun';
import forms from './variants.json';

const alternatives=new Map(forms.map(([code,lemma,...rest])=>[code,{lemma,rest}]));
export function variants(entry:Pick<OsasunEntry,'code'|'lemma_eu'>){
  const item=alternatives.get(entry.code);
  return item?.lemma===entry.lemma_eu?item.rest:[];
}

export function acceptsRosco(slot:RoscoSlot,input:string){
  const guess=normalizeAnswer(input);
  if(!guess)return false;
  if(guess===slot.answer)return true;
  if(slot.rule==='starts'?!guess.startsWith(slot.letter):!guess.includes(slot.letter))return false;
  return variants({code:slot.code,lemma_eu:slot.original}).some(form=>normalizeAnswer(form)===guess);
}
