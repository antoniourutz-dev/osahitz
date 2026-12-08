import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StudentDictionaryView } from '../src/components/StudentDictionaryView';
import { StudyScopeSelect } from '../src/components/StudyScopeSelect';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { searchLexiko } from '../src/data/lexikoCore';
import { STUDY_AREAS, areaForSpecialty } from '../src/data/studyAreas';

const corpus = buildDemoCorpus();

test('dictionary search has one native bilingual radio group, independent of interface language', () => {
  for (const lang of ['eu', 'es'] as const) {
    const html = renderToStaticMarkup(createElement(StudentDictionaryView, {
      lang, corpus, savedCodes: [], onToggleSaved() {}, onPracticeSpecialty() {},
    }));
    assert.equal((html.match(/type="radio"/g) || []).length, 3);
    assert.equal((html.match(/name="lexiko-search-language"/g) || []).length, 3);
    assert.match(html, /Bilaketaren hizkuntza \/ Idioma de búsqueda/);
    assert.match(html, /<input(?=[^>]*value="both")(?=[^>]*checked="")[^>]*>/);
    assert.match(html, /aria-label="Euskara \/ Euskera"/);
    assert.match(html, /aria-label="Gaztelania \/ Castellano"/);
    assert.match(html, /aria-label="Bi hizkuntzak \/ Ambos idiomas"/);
    assert.doesNotMatch(html, /id="lexiko-language"/);
    assert.doesNotMatch(html, />Azalpena<|>Definición en euskera</);
    assert.ok(html.includes('lang="eu"'), 'Basque definitions remain marked with their actual language');
    assert.match(html, /aria-describedby="lexiko-search-help"/);
    assert.match(html, /data-testid="dictionary-filter-toggle" aria-expanded="false"/);
    assert.match(html, /data-testid="dictionary-filters" hidden=""/);
    assert.match(html, /data-testid="dictionary-results"/);
    assert.match(html, /data-testid="dictionary-entry"/);
    for (const example of ['osas*', '*tze', '*odol*']) assert.ok(html.includes(`<code class="font-bold">${example}</code>`));
  }
});

test('search language isolates EU definitions from ES translations while preserving saved and strict scope filters', () => {
  const entry = corpus.entries.find((item) => item.lemma_eu && item.meaning_es)!;
  const es = searchLexiko(corpus, { query: `"${entry.meaning_es}"`, searchLanguage: 'es', savedCodes: [entry.code] });
  assert.deepEqual(es.items.map((item) => item.entry.code), [entry.code]);
  const eu = searchLexiko(corpus, { query: `"${entry.meaning_es}"`, searchLanguage: 'eu', savedCodes: [entry.code] });
  assert.equal(eu.total, entry.lemma_eu.toLowerCase() === entry.meaning_es.toLowerCase() ? 1 : 0);
  assert.equal(searchLexiko(corpus, { query: '*', searchLanguage: 'both', savedCodes: [] }).total, 0);
  assert.equal(searchLexiko(corpus, { query: '*', studyScopes: ['sp:unknown'], savedCodes: [entry.code] }).total, 0);
  assert.equal(es.items[0].entry.definition_eu, entry.definition_eu);
  assert.equal(es.items[0].entry.meaning_es, entry.meaning_es);
});

test('dictionary cards display the matching illustration and only reviewed bilingual examples', () => {
  const entry = {
    ...corpus.entries[0], code: 'OS-MO3-L032', lemma_eu: 'kolon', meaning_es: 'colon',
    status: 'published', editorial_state: 'approved',
  };
  const example = {
    id: 'example', entry_code: entry.code, item_type: 'example', status: 'published',
    validation_state: 'reviewed', text_eu: 'Kolona irudian ageri da.', text_es: 'El colon aparece en la imagen.',
  };
  const html = renderToStaticMarkup(createElement(StudentDictionaryView, {
    lang: 'es', savedCodes: [], onToggleSaved() {}, onPracticeSpecialty() {},
    corpus: { ...corpus, sourceMode: 'oposik', entries: [entry], items: [
      example,
      { ...example, id: 'draft', status: 'draft', text_es: 'Borrador interno' },
      { ...example, id: 'pending', validation_state: 'pending', text_es: 'Pendiente de revisión' },
      { ...example, id: 'monolingual', text_eu: 'Itzulpenik gabe', text_es: '' },
    ] },
  }));
  assert.match(html, /\/iruditegia\/healthicons\/outline\/body\/colon\.svg/);
  assert.match(html, /<p\b[^>]*\blang="eu"[^>]*>Kolona irudian ageri da\./);
  assert.match(html, /<p\b[^>]*\blang="es"[^>]*>El colon aparece en la imagen\./);
  assert.doesNotMatch(html, /Borrador interno|Pendiente de revisión|Itzulpenik gabe/);
});

test('shared scope selector keeps 12 areas and exposes active specialty details', () => {
  const specialty = corpus.specialties.find((sp) => {
    const area = areaForSpecialty(sp.code);
    return area && corpus.specialties.filter((other) => areaForSpecialty(other.code)?.id === area.id).length > 1;
  })!;
  assert.ok(specialty);
  for (const compact of [true, false]) {
    const html = renderToStaticMarkup(createElement(StudyScopeSelect, {
      lang: 'es', corpus, compact, value: 'sp:' + specialty.code, onChange() {},
    }));
    assert.match(html, /<details open=""/);
    assert.ok(html.includes(`value="sp:${specialty.code}" selected=""`));
    assert.equal(STUDY_AREAS.filter((area) => html.includes(`value="${area.id}"`)).length, 12);
  }
});

 test('dictionary prefers a verified Servier variant and includes attribution',()=>{
 const entry={...corpus.entries[0],code:'OS-S26G-0027',lemma_eu:'tentsiometroa',meaning_es:'tensiómetro',status:'published',editorial_state:'approved'};
 const html=renderToStaticMarkup(createElement(StudentDictionaryView,{lang:'es',savedCodes:[],onToggleSaved(){},onPracticeSpecialty(){},corpus:{...corpus,sourceMode:'oposik',entries:[entry],items:[]}}));
 assert.match(html,/\/iruditegia\/servier\/drive-tensiometer\.png/);
 assert.match(html,/Servier Medical Art/);assert.match(html,/CC BY 4\.0/);assert.match(html,/Figura aislada y rasterizada/);
});

 test('dictionary shows standalone Servier procedure with attribution',()=>{
 const entry={...corpus.entries[0],code:'OS-S26E-0012',lemma_eu:'suspertzeko alboko jarrera',meaning_es:'posición lateral de seguridad',status:'published',editorial_state:'approved'};
 const html=renderToStaticMarkup(createElement(StudentDictionaryView,{lang:'es',savedCodes:[],onToggleSaved(){},onPracticeSpecialty(){},corpus:{...corpus,sourceMode:'oposik',entries:[entry],items:[]}}));
 assert.ok(html.includes('/iruditegia/servier/drive-recovery-position.png'));assert.ok(html.includes('Servier Medical Art'));assert.ok(html.includes('CC BY 4.0'));
});

test('dictionary uses the wheelchair illustration without changing the existing lexical record',()=>{
 const entry={...corpus.entries[0],code:'OS-S26DEC01-0027',lemma_eu:'gurpil-aulki',meaning_es:'silla de ruedas',status:'published',editorial_state:'approved'};
 const html=renderToStaticMarkup(createElement(StudentDictionaryView,{lang:'es',savedCodes:[],onToggleSaved(){},onPracticeSpecialty(){},corpus:{...corpus,sourceMode:'oposik',entries:[entry],items:[]}}));
 assert.ok(html.includes('/iruditegia/servier/drive-wheelchair.png'));assert.ok(html.includes('gurpil-aulki'));assert.ok(html.includes('Servier Medical Art'));
});

test('dictionary uses standalone femur illustration and credits',()=>{
 const entry={...corpus.entries[0],code:'OS-G14-D572166907E81EC4EA',lemma_eu:'femur',meaning_es:'fémur',status:'published',editorial_state:'approved'};
 const html=renderToStaticMarkup(createElement(StudentDictionaryView,{lang:'es',savedCodes:[],onToggleSaved(){},onPracticeSpecialty(){},corpus:{...corpus,sourceMode:'oposik',entries:[entry],items:[]}}));
 assert.ok(html.includes('/iruditegia/servier/drive-femur.png'));assert.ok(html.includes('Servier Medical Art'));
});

test('dictionary credits anatomical pointers added by OsaHitz',()=>{
 const entry={...corpus.entries[0],code:'OS-G14-580308A720F07B0661',lemma_eu:'humero',meaning_es:'húmero',status:'published',editorial_state:'approved'};
 const html=renderToStaticMarkup(createElement(StudentDictionaryView,{lang:'es',savedCodes:[],onToggleSaved(){},onPracticeSpecialty(){},corpus:{...corpus,sourceMode:'oposik',entries:[entry],items:[]}}));
 assert.ok(html.includes('/iruditegia/servier/drive-humerus.png'));assert.ok(html.includes('Marca anatómica añadida por OsaHitz'));
});
