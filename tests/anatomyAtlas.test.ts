import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {buildDemoCorpus} from '../src/data/demoCorpus';
import {ATLAS_IMAGES} from '../src/data/atlasImages';
import {ATLAS_MARKERS,atlasPlates,acceptsAtlasAnswer,atlasLabelScore} from '../src/data/anatomyAtlas';
test('four original atlas plates have matching hashes and well-bounded distinct anchors',()=>{
 assert.equal(ATLAS_IMAGES.length,4);const plates=atlasPlates(buildDemoCorpus());assert.equal(plates.length,4);assert.equal(plates.reduce((n,p)=>n+p.points.length,0),22);
 for(const p of plates){const bytes=readFileSync('public'+p.src);assert.equal(createHash('sha256').update(bytes).digest('hex'),p.sha256);assert.equal(bytes.readUInt32BE(16),p.width);assert.equal(bytes.readUInt32BE(20),p.height);assert.equal(p.license,'CC BY 4.0');assert.equal(new Set(p.points.map(x=>x.id)).size,p.points.length);assert.equal(new Set(p.points.map(x=>x.code)).size,p.points.length);for(const x of p.points){assert.ok(x.x>0&&x.x<100&&x.y>0&&x.y<100);assert.ok(acceptsAtlasAnswer(x,x.eu));assert.ok(!acceptsAtlasAnswer(x,'xxxxxxxx'));}}
});
test('atlas accepts explicit source variants, grades label mapping and hides unavailable live entries',()=>{
 const demo=buildDemoCorpus(),digest=atlasPlates(demo).find(p=>p.id==='digestive')!;
 const eso=digest.points.find(p=>p.id==='esophagus')!;assert.ok(acceptsAtlasAnswer(eso,'HESTEGORRIA'));assert.ok(!acceptsAtlasAnswer(eso,'gibel'));
 assert.equal(atlasLabelScore(digest,{liver:digest.points.find(p=>p.id==='liver')!.code}),1);
 const selected=ATLAS_MARKERS.digestive.filter(p=>['liver','stomach','esophagus'].includes(p.id));const entries=selected.map(p=>({code:p.code,lemma_eu:p.eu,meaning_es:p.es,status:'published',editorial_state:'approved',definition_eu:'',entry_type:'term',category_general:'anatomy'}));
 const live={...demo,sourceMode:'oposik' as const,entries};const p=atlasPlates(live)[0];assert.equal(p.points.length,3);assert.ok(!acceptsAtlasAnswer(p.points.find(x=>x.id==='esophagus')!,'hestegorria'));
 assert.equal(atlasPlates({...live,entries:entries.map(e=>({...e,status:'blocked'}))}).length,0);
});
