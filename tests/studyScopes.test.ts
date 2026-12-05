import test from 'node:test';
import assert from 'node:assert/strict';
import type { CorpusSnapshot, GameConfig, OsasunEntry } from '../src/types/osasun';
import { STUDY_AREAS, areaForSpecialty } from '../src/data/studyAreas';
import { resolveStudyScopes, scopeFromGameConfig, filterEligibleEntries, allGroupIds, describeStudyScopes, serializeGroupSelection, deserializeGroupSelection } from '../src/data/oposikAdapter';
import { searchLexiko, matchesLexikoPattern } from '../src/data/lexikoCore';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { generateGame } from '../src/engines/registry';

const entry = (code: string, lemma_eu: string, meaning_es: string): OsasunEntry => ({
  code, lemma_eu, meaning_es, definition_eu: 'Osasuna eta odola zaintzeko azalpen bat.',
  entry_type: 'term', category_general: 'Osasuna', editorial_state: 'reviewed', status: 'published',
});
const data: CorpusSnapshot = {
  sourceMode: 'oposik', sourceLabel: 'Unit test', loadedAt: '2026-12-05',
  entries: [entry('a','osasun','salud'),entry('b','sendatze','curación'),entry('c','odol','sangre'),entry('d','hitz','palabra'),entry('unassigned','gako','clave'),{...entry('blocked','osasungintza','sanidad'),status:'blocked'}],
  assignments: [
    { entry_code:'a',specialty_code:'pediatria.salud_infantil',review_state:'suggested' },
    { entry_code:'b',specialty_code:'enfermeria_comunitaria',review_state:'suggested' },
    { entry_code:'c',specialty_code:'pediatria.salud_infantil.fiebre',review_state:'approved' },
    { entry_code:'d',specialty_code:'celadores',review_state:'suggested' },
    { entry_code:'d',specialty_code:'pediatria',review_state:'rejected' },
    { entry_code:'blocked',specialty_code:'pediatria',review_state:'approved' },
  ], specialties:[], senses:[], items:[], sources:[], evidence:[],
};
const codes = (result: ReturnType<typeof searchLexiko>) => result.items.map(x => x.entry.code).sort();
test('wildcards search full lexical forms, not definitions; one character and exact mode', () => {
  assert.deepEqual(codes(searchLexiko(data,{query:'osas*',searchLanguage:'eu'})),['a']);
  assert.deepEqual(codes(searchLexiko(data,{query:'*tze',searchLanguage:'eu'})),['b']);
  assert.deepEqual(codes(searchLexiko(data,{query:'*odol*',searchLanguage:'eu'})),['c']);
  assert.deepEqual(codes(searchLexiko(data,{query:'h?tz',searchLanguage:'eu'})),['d']);
  assert.deepEqual(codes(searchLexiko(data,{query:'"osasun"',searchLanguage:'eu'})),['a']);
  assert.deepEqual(codes(searchLexiko(data,{query:'curacion',searchLanguage:'es'})),['b']);
  assert.equal(searchLexiko(data,{query:'curacion',searchLanguage:'eu'}).total,0);
  assert.equal(matchesLexikoPattern('MÚSCULO','m?sculo'),true);
  assert.equal(matchesLexikoPattern('azkura','a.z*'),false);
  assert.equal(matchesLexikoPattern('azkura','a*ra'),true);
  assert.equal(matchesLexikoPattern('azkura','a??ra'),false);
});
test('all 53 root specialties are represented once in 12 areas', () => {
  assert.equal(STUDY_AREAS.length,12);
  const roots = STUDY_AREAS.flatMap(area=>area.roots);
  assert.equal(roots.length,53);
  assert.equal(new Set(roots).size,53);
  assert.equal(areaForSpecialty('gestion_sanitaria.recursos_humanos')?.id,'area_gestion');
  assert.equal(areaForSpecialty('enfermeria_comunitaria')?.id,'area_primaria');
});
test('dictionary and games use exactly the same area, subarea and combined scope membership', () => {
  for (const [scopes,expected] of [
    [['all'],['a','b','c','d','unassigned']],
    [['area_pediatria'],['a','c']],
    [['sp:pediatria.salud_infantil'],['a','c']],
    [['area_pediatria','area_celadores'],['a','c','d']],
    [['area_primaria','sp:pediatria.salud_infantil'],['a','b','c']],
    [['area_pediatria','sp:celadores'],['a','c','d']],
    [['unknown'],[]],
  ] as [string[],string[]][]) {
    assert.deepEqual(codes(searchLexiko(data,{studyScopes:scopes})),expected);
    assert.deepEqual(filterEligibleEntries(data,resolveStudyScopes(scopes)).entries.map(e=>e.code).sort(),expected);
  }
  const combined = resolveStudyScopes(['area_pediatria','area_celadores']);
  const reopened = resolveStudyScopes([scopeFromGameConfig(combined)]);
  assert.deepEqual(reopened,combined);
  assert.equal(serializeGroupSelection(allGroupIds()),'all');
  assert.deepEqual(deserializeGroupSelection(serializeGroupSelection(['area_pediatria'])),['area_pediatria']);
});
test('a set of eight new areas does not accidentally select all vocabulary', () => {
  const scopes = STUDY_AREAS.slice(0,8).map(area=>area.id);
  assert.equal(filterEligibleEntries(data,resolveStudyScopes(scopes)).entries.some(e=>e.code==='unassigned'),false);
});
test('crossword uses only eligible selected terms or explicitly fails; metadata stores the scope', () => {
  const corpus = buildDemoCorpus();
  const config: GameConfig = {
    gameType:'gurutzegrama',seed:'AREA-CHECK',title:'',...resolveStudyScopes(['area_pediatria','area_cuidados']),
    wordCount:4,difficulty:'ertaina',clueLang:'eu',includePhrases:false,includedCodes:[],excludedCodes:[],allowProvisionalSpecialties:true,
  };
  const allowed=new Set(filterEligibleEntries(corpus,config).entries.map(e=>e.code));
  assert.ok(allowed.size>=4);
  const game=generateGame(corpus,config);
  assert.equal(game.sourceTerms.length,4);
  assert.ok(game.sourceTerms.every(term=>allowed.has(term.code)));
  assert.deepEqual(game.studyScopeLabels,describeStudyScopes(corpus,config));
  assert.deepEqual(game.studyScopeLabels?.es,['Enfermería y cuidados','Pediatría']);
  assert.throws(()=>generateGame(corpus,{...config,...resolveStudyScopes(['sp:unknown'])}));
});
