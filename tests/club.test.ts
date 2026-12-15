import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeJoin,startOfWeekEnding} from '../src/data/clubApi';
import {imageRiddles} from '../src/data/quickGames';
import {readFileSync} from 'node:fs';
test('All 15 centres have different prefixes and their invitations are not in source',()=>{
  const text=readFileSync('integrations/centros/instalar.sql','utf8');
  assert.equal(new Set([...text.matchAll(/, '([A-Z]{3})'\)/g)].map(m=>m[1])).size,15);
  assert.doesNotMatch(text,/[A-Z]{3}-\d{3}/);
  assert.deepEqual(normalizeJoin(' abc-012 ',' Argi  Bat '),{code:'ABC012',alias:'Argi Bat'});
  assert.throws(()=>normalizeJoin('OZ01010','Lur'),/code/);
  assert.throws(()=>normalizeJoin('ABC012','<bad>'),/alias/);
});
test('Rolling week covers today and six calendar days even across DST, Mondays and New Year',()=>{
  assert.equal(startOfWeekEnding('2026-12-14'),'2026-12-08');
  assert.equal(startOfWeekEnding('2027-01-02'),'2026-12-27');
  assert.equal(startOfWeekEnding('2026-03-30'),'2026-03-24');
});
test('Riddle uploads require neither redeployment nor manual JSON',()=>{
  const files=['juegos/003__sudurra__la-nariz.webp','juegos/004__begia.png','juegos/005__aho-zabalik.jpg',
    'juegos/bad.webp','juegos/002__x.svg','juegos/../001__a.png','private/005__bad.jpg'].map(name=>({name,version:45}));
  const cards=imageRiddles(files,'https://example.org');
  assert.deepEqual(cards.map(x=>x.answer),['sudurra','begia','aho zabalik']);
  assert.equal(cards[0].meaning_es,'la nariz');
  assert.equal(cards[0].image,'https://example.org/juegos/003__sudurra__la-nariz.webp?v=45');
});
