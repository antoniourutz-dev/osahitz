import test from 'node:test';
import assert from 'node:assert/strict';
import {dailySoup,line,matchSoup,soupPaths,isSoupWord} from '../src/engines/dailySoup';
import {createEguneroChallenge} from '../src/data/egunero';
import {activityFixture} from './activityFixture';

const terms=['begi','sudur','azal','bihotz','bular','belaun'].map(eu=>({code:eu,eu}));
test('Daily review is deterministic and all targets can be selected on straight lines and both diagonals',()=>{
  const counts=new Set<number>();
  for(let i=0;i<366;i++){
    const day=new Date(Date.UTC(2028,0,i+1)).toISOString().slice(0,10);
    const source={terms,missed:['belaun']};
    const board=dailySoup(day,source)!;
    assert.deepEqual(board,dailySoup(day,source));
    assert.equal(board.words[0],'BELAUN');
    counts.add(board.words.length);
    for(const word of board.words){
      assert.ok(board.letters.some((_,a)=>[1,board.size,board.size-1,board.size+1].some(step=>{
        const b=a+step*(word.length-1);
        return matchSoup(board,a,b)?.word===word&&matchSoup(board,b,a)?.word===word;
      })));
    }
  }
  assert.deepEqual([...counts].sort(),[2,3,4]);
});
test('Reject bends, wraps, corrupted indices, repeated terms and multiword expressions',()=>{
  for(const [a,b] of [[5,7],[0,15],[-1,3],[2,36],[2,3.5]])assert.deepEqual(line(6,a,b),[]);
  assert.equal(dailySoup('day',{terms:[terms[0],{code:'a',eu:'BEGI'},{code:'b',eu:'bi hitz'}]}),null);
});
test('The daily crossword alone provides enough terms for a short review',()=>{
  const challenge=createEguneroChallenge(activityFixture());
  const board=dailySoup(challenge.date,{terms:challenge.crossword.entries.map(e=>e.card)});
  assert.equal(board?.words.length,2);
});

test('Reject abbreviations, including nouns written as acronyms, before uppercasing',()=>{
  for(const w of ['HTA','hta','GIB','PACS','RIS','DICOM','hies','HbA1c','T.A.','bi hitz','odol-analisi','PCR','xXx'])assert.equal(isSoupWord(w),false,w);
  for(const type of ['LABURDURA','SIGLA','Acrónimo','abreviatura','akronimoa'])assert.equal(isSoupWord('abc',type),false);
  assert.ok(isSoupWord('min')&&isSoupWord('Begi')&&isSoupWord('muin'));
  assert.equal(dailySoup('x',{terms:[terms[0],{code:'a',eu:'abc',entry_type:'LABURDURA'},{code:'b',eu:'HTA'}]}),null);
});
test('Every three-word round has a row, column and diagonal. Server accepts either tap order.',()=>{
  const slopes=new Set<number>();
  for(let i=0;i<366;i++){
    const board=dailySoup(String(i),{terms},3)!;
    const paths=soupPaths(board);
    const directions=new Set<number>();
    for(const word of board.words){
      assert.ok(paths[word].length);
      for(const path of paths[word]){
        const [a,b]=path.split('-').map(Number);
        const reverse=matchSoup(board,b,a)!;
        assert.equal(reverse.word,word);
        assert.equal(reverse.path[0]+'-'+reverse.path.at(-1),path);
        const step=(b-a)/(word.length-1);
        directions.add(step);slopes.add(step);
      }
    }
    assert.ok(directions.has(1)&&directions.has(6)&&(directions.has(5)||directions.has(7)));
    const easy=dailySoup(String(i),{terms},3,false)!;
    assert.ok(Object.values(soupPaths(easy)).every(paths=>paths.length>0&&paths.every(p=>{
      const [a,b]=p.split('-').map(Number);
      return a%6===b%6||Math.floor(a/6)===Math.floor(b/6);
    })));
  }
  assert.deepEqual([...slopes].sort(),[1,5,6,7]);
  assert.deepEqual(line(6,30,5),[5,10,15,20,25,30]);
  assert.deepEqual(line(6,0,35),[0,7,14,21,28,35]);
});
