// Both the private reader and the game server consume the same ordered artwork
// list. Preserve the previous last-match behaviour for an existing numeric ID.
// Give another file with that prefix its own number, never overwrite a real ID.
/** @param {{name:string, version?:number}[]} images */
export function numberPictures(images){
  const entries=images.map(item=>({...item,cardId:/^juegos\/(\d{3,5})__/.exec(item.name)?.[1]}));
  const reserved=new Set(entries.map(row=>row.cardId));
  const seen=new Set();
  for(let i=entries.length-1;i>=0;i--){
    const row=entries[i];
    if(!row.cardId)continue;
    if(seen.has(row.cardId)){
      // Stable spare range for duplicate prefixes, independent of unrelated uploads.
      let spare=90000+Number(row.cardId)%10000;
      let tries=0;
      while(reserved.has(String(spare))){
        if(++tries>=10000)throw Error('No spare picture IDs');
        spare=spare===99999?90000:spare+1;
      }
      row.cardId=String(spare);
      reserved.add(row.cardId);
    }
    seen.add(row.cardId);
  }
  return entries;
}
