import { SERVIER_PATHOLOGY_ASSETS } from '../src/data/servierPathologyAssets';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { VISUAL_PILOT } from '../src/data/visualPilot';
import { SERVIER_ASSETS } from '../src/data/servierAssets';
import { SERVIER_DRIVE_ASSETS, SERVIER_DRIVE_STANDALONE } from '../src/data/servierDriveAssets';
import { acceptsVisualAnswer,buildVisualCrossword,crosswordCells,searchVisualCards,visualCards,visualPairs,visualCardsConflict,practiceVisualCards,visualCredits,selectVisualSource,visualChoices,selectVisualPracticeSource,isAnnotatedVisual } from '../src/data/visualLexicon';
import { buildDemoCorpus } from '../src/data/demoCorpus';
test('every visual pilot record points to an unchanged original SVG and unique lexical code',()=>{
 const ids=new Set(),codes=new Set();
 for(const r of VISUAL_PILOT){assert.ok(!ids.has(r.id)&&!codes.has(r.code));ids.add(r.id);codes.add(r.code);const bytes=readFileSync('public'+r.src);assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),r.sha);assert.ok(bytes.toString().includes('<svg'));}
});
test('visual search, answer variants and paired rounds use unique published snapshot concepts',()=>{
 const cards=visualCards(buildDemoCorpus());assert.equal(cards.length,VISUAL_PILOT.length);const heart=cards.find(c=>c.eu==='bihotz')!;
 assert.ok(acceptsVisualAnswer(heart,' BIHOTZA '));assert.ok(!acceptsVisualAnswer(heart,'gibel'));assert.ok(searchVisualCards(cards,'corazon','all').some(c=>c.id===heart.id));assert.ok(searchVisualCards(cards,'bih*','all').some(c=>c.id===heart.id));
 const pairs=visualPairs(cards,'seed');assert.equal(pairs.images.length,6);assert.deepEqual(pairs.images.map(c=>c.code).sort(),pairs.words.map(c=>c.code).sort());
});
test('live mode removes withdrawn or changed entries and aliases',()=>{
 const demo=buildDemoCorpus(),r=VISUAL_PILOT.find(c=>c.eu==='pankrea')!;
 const entry={code:r.code,lemma_eu:r.eu,meaning_es:r.es,definition_eu:'Digestio-aparatuko guruina.',entry_type:'term',category_general:'',editorial_state:'approved',status:'published'};
 const live={...demo,sourceMode:'oposik' as const,entries:[entry]};
 const cards=visualCards(live);assert.equal(cards.length,1);assert.equal(cards[0].definitionEu,entry.definition_eu);assert.ok(!acceptsVisualAnswer(cards[0],'are'));assert.equal(visualCards({...live,entries:[{...entry,status:'blocked'}]}).length,0);assert.equal(visualCards({...live,entries:[{...entry,lemma_eu:'aldaketa'}]}).length,0);
});
test('visual crossword is connected, bounded, and crossing letters agree',()=>{
 const cards=visualCards(buildDemoCorpus());
 for(const seed of ['one','two','three','four','five']){
 const board=buildVisualCrossword(cards,seed);assert.ok(board);assert.ok(board.entries.length>=4&&board.entries.length<=5);assert.ok(board.rows<=15&&board.cols<=15);const grid=crosswordCells(board,{},true);assert.ok([...grid.values()].every(c=>!c.conflict&&c.letter===c.answer));
 const edges=new Map(board.entries.map(e=>[e.card.id,new Set<string>()]));const owners=new Map<string,string[]>();for(const e of board.entries){for(let i=0;i<e.word.length;i++){const k=(e.row+(e.dir==='V'?i:0))+','+(e.col+(e.dir==='H'?i:0));const old=owners.get(k)||[];for(const id of old){edges.get(id)!.add(e.card.id);edges.get(e.card.id)!.add(id);}owners.set(k,[...old,e.card.id]);}}
 const seen=new Set<string>(),stack=[board.entries[0].card.id];while(stack.length){const v=stack.pop()!;if(seen.has(v))continue;seen.add(v);stack.push(...edges.get(v)!);}assert.equal(seen.size,board.entries.length);
 }
});

test('expanded catalogue has 181 distinct concepts; context excluded from games',()=>{
 const cards=visualCards(buildDemoCorpus());assert.equal(cards.length,181);
 assert.ok(practiceVisualCards(cards).length>58);assert.ok(practiceVisualCards(cards).length<cards.length);
 assert.ok(cards.some(c=>c.id==='healthicons:body/colon'&&!c.practice));
 for(const seed of Array.from({length:20},(_,i)=>'pair-'+i)){
  const round=visualPairs(cards,seed);assert.equal(round.images.length,6);
  for(const [i,a] of round.images.entries()){assert.ok(a.practice);for(const b of round.images.slice(i+1))assert.equal(visualCardsConflict(a,b),false);}
 }
 assert.equal(searchVisualCards(cards,'"bihotz"','all').length,1);
});

test('Servier originals are hashed, licensed and variants of the same lexical code',()=>{
 const corpus=buildDemoCorpus(),original=visualCards(corpus),all=visualCards(corpus,'all'),servier=visualCards(corpus,'servier'),mixed=visualCards(corpus,'mixed');
 assert.equal(SERVIER_ASSETS.length,10);assert.equal(SERVIER_DRIVE_ASSETS.length,10);assert.equal(SERVIER_DRIVE_STANDALONE.length,24);assert.equal(servier.length,51);assert.equal(all.length,original.length+51);assert.equal(mixed.length,original.length+31);
 assert.equal(new Set(mixed.map(c=>c.code)).size,original.length+31);
 for(const a of [...SERVIER_ASSETS,...SERVIER_DRIVE_ASSETS]){
  const bytes=readFileSync('public'+a.src);assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),a.sha);assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256);
  assert.equal(bytes.readUInt32BE(16),a.width);assert.equal(bytes.readUInt32BE(20),a.height);assert.equal(a.license,'CC BY 4.0');
  const c=servier.find(c=>c.id===a.id)!;const base=original.find(c=>c.id===a.baseId)!;assert.equal(c.code,base.code);assert.equal(c.eu,base.eu);assert.deepEqual(c.accepted,base.accepted);assert.ok(visualCardsConflict(c,base));assert.equal(c.practice,base.practice);
 }
 assert.equal(selectVisualSource(all,'healthicons').length,original.length);
 assert.ok(visualCredits(servier).join(' ').includes('https://creativecommons.org/licenses/by/4.0/'));
 assert.ok(!visualCredits(original).join(' ').includes('Servier'));
 const base=original.find(c=>c.eu==='bihotz')!;
 const entry={code:base.code,lemma_eu:base.eu,meaning_es:base.es,definition_eu:'',entry_type:'term',category_general:'',editorial_state:'approved',status:'published'};
 const live={...corpus,sourceMode:'oposik' as const,entries:[entry]};
 assert.equal(visualCards(live,'all').length,2);assert.equal(visualCards({...live,entries:[{...entry,status:'blocked'}]},'all').length,0);
});


test('visual recognition options are deterministic, relevant and never ambiguous aliases',()=>{
 const cards=visualCards(buildDemoCorpus(),'all');
 const correct=cards.find(c=>c.eu==='bihotz'&&c.practice)!;
 const options=visualChoices(cards,correct,'options');
 assert.equal(options.length,4);assert.deepEqual(options,visualChoices(cards,correct,'options'));
 assert.equal(options.filter(c=>c.id===correct.id).length,1);
 assert.ok(options.every(c=>c.practice));
 for(const [i,a] of options.entries())for(const b of options.slice(i+1))assert.equal(visualCardsConflict(a,b),false);
 assert.equal(visualChoices([correct],correct,'only').length,1);
 const availableSameGroup=practiceVisualCards(cards).filter(c=>c.group===correct.group&&!visualCardsConflict(c,correct));
 if(availableSameGroup.length>=3)assert.ok(options.every(c=>c.group===correct.group));
});

 test('mixed practice rotates existing representations without duplicate concepts',()=>{
 const all=visualCards(buildDemoCorpus(),'all'),ids=new Set<string>();
 for(let i=0;i<30;i++){
  const cards=selectVisualPracticeSource(all,'mixed','round-'+i);
  assert.equal(cards.length,VISUAL_PILOT.length+31);assert.equal(new Set(cards.map(c=>c.code)).size,VISUAL_PILOT.length+31);
  assert.deepEqual(cards,selectVisualPracticeSource(all,'mixed','round-'+i));
  ids.add(cards.find(c=>c.eu==='bihotz')!.id);
 }
 assert.equal(ids.size,2);
 assert.deepEqual(selectVisualPracticeSource(all,'servier','fixed'),selectVisualSource(all,'servier'));
});

 test('IRUDITEGIA-010 adds contextual illustrations without ambiguous quiz questions',()=>{
 const cards=visualCards(buildDemoCorpus());
 for(const term of ["ziurtagiri","txorrota","desinfektatzaile","gomazko eskularru","gortasun","mozorro"]){
  const card=cards.find(c=>c.eu===term);assert.ok(card,term);assert.equal(card.practice,false);
  assert.ok(!practiceVisualCards(cards).some(c=>c.id===card.id));
 }
});

 test('Drive variants preserve clinical identity, attribution and safe practice boundary',()=>{
 const corpus=buildDemoCorpus(),cards=visualCards(corpus,'servier');
 for(const a of SERVIER_DRIVE_ASSETS){const c=cards.find(x=>x.id===a.id)!;assert.ok(c);assert.ok(['SMART-Medical-equipment.pptx','SMART-Medical-acts.pptx','SMART-Bones.pptx','SMART-Muscles.pptx'].includes(a.sourceFile));assert.match(a.sourceFileSha256,/^[a-f0-9]{64}$/);assert.ok(a.sourceSlide>=1);assert.ok(visualCredits([c]).some(line=>line.includes('rasterized')));}
 assert.equal(cards.find(c=>c.id==='servier:drive-dialysis')!.practice,false);
 for(const slug of ['tensiometer','glucometer','thermometer'])assert.equal(cards.find(c=>c.id==='servier:drive-'+slug)!.practice,true);
 const mixed=visualCards(corpus,'mixed');assert.equal(new Set(mixed.map(c=>c.code)).size,mixed.length);
});

 test('IRUDITEGIA-012 independent Servier cards obey live corpus identity and contextual use',()=>{
 const demo=buildDemoCorpus(),all=visualCards(demo,'all'),mixed=visualCards(demo,'mixed');
 assert.equal(all.length,232);assert.equal(mixed.length,212);
 for(const a of SERVIER_DRIVE_STANDALONE){
  const bytes=readFileSync('public'+a.src);assert.equal(bytes.length,a.bytes);assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),a.sha);assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256);assert.equal(bytes.readUInt32BE(16),a.width);assert.equal(bytes.readUInt32BE(20),a.height);assert.equal(a.license,'CC BY 4.0');
  const entry={...demo.entries[0],code:a.code,lemma_eu:a.eu,meaning_es:a.es,definition_eu:'Testuingurua.',status:'published',editorial_state:'approved'};
  const live={...demo,sourceMode:'oposik' as const,entries:[entry]};
  for(const source of ['all','mixed','servier'] as const){const cards=visualCards(live,source);assert.equal(cards.length,1);assert.equal(cards[0].id,a.id);assert.equal(cards[0].practice,a.practice);assert.equal(cards[0].definitionEu,'Testuingurua.');assert.equal(cards[0].sourcePage,a.page);assert.ok(visualCredits(cards).some(x=>x.includes('rasterized')));assert.equal(practiceVisualCards(cards).length,a.practice?1:0);}
  assert.equal(visualCards(live,'healthicons').length,0);
  assert.equal(visualCards({...live,entries:[{...entry,status:'blocked'}]},'all').length,0);
  assert.equal(visualCards({...live,entries:[{...entry,lemma_eu:'aldaketa'}]},'all').length,0);
  assert.equal(mixed.filter(c=>c.code===a.code).length,1);
 }
 assert.equal(mixed.find(c=>c.code==='OS-C095')!.id,'servier:drive-cpr');
 for(const slug of ['cpr','femoral-pulse','recovery-position'])assert.ok(!practiceVisualCards(all).some(c=>c.id==='servier:drive-'+slug));
});

test('IRUDITEGIA-013 equipment variants and contextual laboratory illustrations',()=>{
 const corpus=buildDemoCorpus(),all=visualCards(corpus,'all'),mixed=visualCards(corpus,'mixed'),practice=practiceVisualCards(all);
 const batch=[...SERVIER_DRIVE_ASSETS,...SERVIER_DRIVE_STANDALONE].filter(a=>a.sourceGroupIds&&a.sourceFile==='SMART-Medical-equipment.pptx');
 assert.equal(batch.length,9);assert.ok(batch.every(a=>a.sourceGroupIds!.length>0&&a.sourceGroupIds!.every(n=>Number.isInteger(n)&&n>0)));
 for(const slug of ['crutch','wheelchair'])assert.ok(practice.some(c=>c.id==='servier:drive-'+slug));
 for(const slug of ['pcr-strip','blood-sample','urine-sample','stool-culture','perfusion','compression-stocking','walker'])assert.ok(!practice.some(c=>c.id==='servier:drive-'+slug));
 for(const slug of ['stethoscope','otoscope','hospital-bed','scale','sling'])assert.ok(!all.some(c=>c.id==='servier:drive-'+slug));
 for(const a of batch){assert.ok(mixed.some(c=>c.id===a.id));assert.ok(visualCredits([{id:a.id}]).join(' ').includes('palette reduced'));}
 assert.equal(new Set(mixed.map(c=>c.code)).size,mixed.length);
});

test('IRUDITEGIA-014 anatomy cards preserve aliases and exclude broad ambiguous bone distractors',()=>{
 const corpus=buildDemoCorpus(),all=visualCards(corpus,'all'),mixed=visualCards(corpus,'mixed'),practice=practiceVisualCards(all);
 const batch=[...SERVIER_DRIVE_ASSETS,...SERVIER_DRIVE_STANDALONE].filter(a=>['skull','spine','vertebra','pelvis','femur','knee','elbow','muscle','smooth-muscle'].some(slug=>a.id==='servier:drive-'+slug));
 assert.equal(batch.length,9);assert.ok(batch.every(a=>a.sourceGroupIds?.length===1));
 for(const slug of ['skull','spine','vertebra','pelvis','femur','muscle'])assert.ok(practice.some(c=>c.id==='servier:drive-'+slug));
 for(const slug of ['knee','elbow','smooth-muscle'])assert.ok(!practice.some(c=>c.id==='servier:drive-'+slug));
 const femur=mixed.find(c=>c.id==='servier:drive-femur')!,muscle=mixed.find(c=>c.id==='servier:drive-muscle')!,bone=mixed.find(c=>c.code==='OS-C083')!;
 assert.ok(acceptsVisualAnswer(femur,'izterrezurra'));assert.ok(acceptsVisualAnswer(muscle,'giharra'));assert.ok(visualCardsConflict(femur,bone));
 assert.ok(!visualChoices(all,femur,'anatomy').some(c=>c.code===bone.code));
 const entry={...corpus.entries[0],code:femur.code,lemma_eu:femur.eu,meaning_es:femur.es,status:'published',editorial_state:'approved'};
 const live={...corpus,sourceMode:'oposik' as const,entries:[entry]};
 assert.ok(!acceptsVisualAnswer(visualCards(live,'mixed')[0],'izterrezur'));
 assert.equal(new Set(mixed.map(c=>c.code)).size,mixed.length);
});

test('IRUDITEGIA-015 annotated anatomical structures have stable identity and explicit modification credits',()=>{
 const corpus=buildDemoCorpus(),all=visualCards(corpus,'all'),mixed=visualCards(corpus,'mixed'),practice=practiceVisualCards(all);
 const batch=SERVIER_DRIVE_STANDALONE.filter(a=>["servier:drive-humerus","servier:drive-tibia","servier:drive-fibula","servier:drive-radius","servier:drive-ulna","servier:drive-carpus","servier:drive-tendon","servier:drive-cortical-bone","servier:drive-trabecular-bone"].includes(a.id));
 assert.equal(batch.length,9);assert.equal(batch.filter(a=>a.annotation).length,8);
 for(const a of batch){const c=mixed.find(c=>c.id===a.id)!;assert.ok(c);assert.equal(isAnnotatedVisual(c),!!a.annotation);assert.equal(c.practice,a.practice);assert.equal(visualCredits([c]).some(line=>line.includes('pointers or outlines')),!!a.annotation);if(a.annotation){assert.equal(a.sourceCrop?.length,4);assert.equal(a.sourcePreview?.length,2);}}
 for(const slug of ['humerus','tibia','fibula','radius','ulna'])assert.ok(practice.some(c=>c.id==='servier:drive-'+slug));
 for(const slug of ['carpus','tendon','cortical-bone','trabecular-bone'])assert.ok(!practice.some(c=>c.id==='servier:drive-'+slug));
 const humerus=mixed.find(c=>c.id==='servier:drive-humerus')!,tibia=mixed.find(c=>c.id==='servier:drive-tibia')!,bone=mixed.find(c=>c.code==='OS-C083')!;
 assert.ok(acceptsVisualAnswer(humerus,'besahezurra'));assert.ok(acceptsVisualAnswer(tibia,'tibia'));assert.ok(!acceptsVisualAnswer(tibia,'tibiaa'));assert.ok(visualCardsConflict(humerus,bone));assert.ok(!visualChoices(all,humerus,'marked').some(c=>c.code===bone.code));
 assert.equal(new Set(mixed.map(c=>c.code)).size,mixed.length);
});

test('IRUDITEGIA-016 pathology illustrations are contextual, attributable and exact live matches',()=>{
 const demo=buildDemoCorpus(),mixed=visualCards(demo,'mixed');
 assert.equal(SERVIER_PATHOLOGY_ASSETS.length,7);
 for(const a of SERVIER_PATHOLOGY_ASSETS){
  const b=readFileSync('public'+a.src);
  assert.equal(b.length,a.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),a.sha256);
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),a.sha);
  assert.equal(b.readUInt32BE(16),a.width);assert.equal(b.readUInt32BE(20),a.height);
  assert.equal(a.license,'CC BY 4.0');assert.equal(a.practice,false);
  assert.equal(mixed.filter(c=>c.code===a.code).length,1);
  const entry={...demo.entries[0],code:a.code,lemma_eu:a.eu,meaning_es:a.es,status:'published',editorial_state:'approved'};
  const live={...demo,sourceMode:'oposik' as const,entries:[entry]};
  const cards=visualCards(live,'all');assert.equal(cards.length,1);assert.equal(cards[0].sourcePage,a.page);
  assert.equal(practiceVisualCards(cards).length,0);
  assert.equal(visualCards({...live,entries:[{...entry,meaning_es:'mismatch'}]},'all').length,0);
  assert.equal(visualCards({...live,entries:[{...entry,status:'blocked'}]},'all').length,0);
  assert.ok(visualCredits(cards).some(x=>x.includes('CC BY 4.0')));
  assert.ok(!visualCredits(cards).some(x=>x.includes('rasterized')));
 }
});
