import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateSync} from 'node:zlib';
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
 const chunk=(name:string,data:Buffer)=>{
   const payload=Buffer.concat([Buffer.from(name),data]);let crc=0xffffffff;
   for(const byte of payload){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
   const head=Buffer.alloc(4),tail=Buffer.alloc(4);head.writeUInt32BE(data.length);tail.writeUInt32BE((crc^0xffffffff)>>>0);
   return Buffer.concat([head,payload,tail]);
 };
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(1,0);ihdr.writeUInt32BE(1,4);ihdr[8]=8;ihdr[9]=2;
 const png=new Uint8Array(Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(Buffer.from([0,0,0,0]))),chunk('IEND',Buffer.alloc(0))]));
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

test('Servier magazine pages preserve exact image identity and old Health Icons pages still resolve',()=>{
 const corpus=buildDemoCorpus(),old=createVisualMagazinePage(visualCards(corpus),'sheet','old-healthicons'),detailed=createVisualMagazinePage(visualCards(corpus,'servier'),'sheet','servier-sheet');
 assert.ok(old.terms.every(t=>t.id.startsWith('healthicons:')));
 assert.ok(detailed.terms.every(t=>t.id.startsWith('servier:')));
 assert.equal(resolveVisualMagazinePage(detailed).cards.length,detailed.terms.length);
 validateVisualMagazinePages([old,detailed],visualCards(corpus,'all'));
 assert.throws(()=>validateVisualMagazinePages([detailed],visualCards(corpus)));
});

test('new standalone anatomical illustrations resolve in saved sheets and crosswords',()=>{
 const anatomy=visualCards(buildDemoCorpus(),'servier').filter(c=>['servier:drive-vertebra','servier:drive-pelvis','servier:drive-femur','servier:drive-muscle','servier:drive-skull','servier:drive-spine'].includes(c.id));
 assert.equal(anatomy.length,6);
 const sheet=createVisualMagazinePage(anatomy,'sheet','anatomy-014');assert.equal(resolveVisualMagazinePage(sheet).cards.length,6);
 const grid=createVisualMagazinePage(anatomy,'crossword','anatomy-014-grid');assert.ok(resolveVisualMagazinePage(grid).board);
});
