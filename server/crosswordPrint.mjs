import {hash} from './club.mjs';

// Match the authenticated profile only. Keep the player name out of the public repository.
const recipient='4acaeee400e84c17b89ae0e0299f2cbd4ba330c28a3f57a1a24f96d9582c6884';
export function crosswordPrinter(member){
  return member?.hasPassword===true && typeof member.alias==='string' &&
    hash(member.alias.toLowerCase()+':'+member.centre)===recipient;
}
export function canReadWorkshop(member,file){
  return member?.canEdit===true ||
    (crosswordPrinter(member) && /^(PrintSheetPreview|CrosswordPaper)-[\w-]+\.js$/.test(file));
}
