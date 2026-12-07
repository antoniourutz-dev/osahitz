import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { visualCards } from '../src/data/visualLexicon';
import { createVisualMagazinePage,resolveVisualMagazinePage,validateVisualMagazinePages } from '../src/data/visualMagazine';
import { buildMagazinePdfBytes } from '../src/exporters/pdfExporter';
import { buildMagazineWordDocument } from '../src/exporters/wordExporter';
import { DEFAULT_PRINT_SETTINGS } from '../src/storage/editorialLibrary';
import { Packer } from 'docx';
import type { MagazineIssue } from '../src/types/osasun';
const cards=visualCards(buildDemoCorpus());
test('visual magazine snapshots are reproducible and cannot substitute foreign or changed assets',()=>{
 const page=createVisualMagazinePage(cards,'crossword','mag-test');
 assert.deepEqual(createVisualMagazinePage(cards,'crossword','mag-test'),page);
 assert.ok(resolveVisualMagazinePage(page).board);
 assert.throws(()=>resolveVisualMagazinePage({...page,terms:page.terms.map((t,i)=>i===0?{...t,sha:'changed'}:t)}));
 assert.throws(()=>validateVisualMagazinePages([page,page]));
 assert.throws(()=>resolveVisualMagazinePage(page,cards.filter(c=>c.id!==page.terms[0].id)));
});
test('visual pages embed image data in A4 and A5 PDF and editable DOCX',async()=>{
 const visualPages=[createVisualMagazinePage(cards,'sheet','sheet-test'),createVisualMagazinePage(cards,'crossword','grid-test')];
 const now=new Date().toISOString();
 const base:MagazineIssue={id:'MAG-VIS',title:'Iruditegia',issueNumber:'01',theme:'Visual',subtitle:'Euskara',specialties:[],difficulty:'mixta',format:'A4',colorMode:'bw',includeAnswerKey:true,allowPedagogicalRepetition:true,gameIds:[],visualPages,editorialState:'draft',createdAt:now,updatedAt:now};
 // Unit fixture: a minimal PNG, not a medical icon. Browser checks exercise actual SVG conversion.
 const png=new Uint8Array(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=','base64'));
 const images=new Map(visualPages.flatMap(p=>p.terms.map(t=>[t.id,png] as const)));
 for(const format of ['A4','A5'] as const){
  const issue={...base,format};
  assert.throws(()=>buildMagazinePdfBytes(issue,[],DEFAULT_PRINT_SETTINGS,'es'),/imagen visual/);
  const pdf=Buffer.from(buildMagazinePdfBytes(issue,[],DEFAULT_PRINT_SETTINGS,'es',images));
  assert.equal(pdf.subarray(0,5).toString(),'%PDF-');assert.match(pdf.toString('latin1'),/\/Subtype \/Image/);
  const word=await Packer.toBuffer(buildMagazineWordDocument(issue,[],DEFAULT_PRINT_SETTINGS,'eu',images));
  assert.equal(word.subarray(0,2).toString(),'PK');assert.ok(word.includes(Buffer.from('word/media/')));
 }
});
