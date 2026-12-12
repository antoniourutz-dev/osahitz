import test from 'node:test';
import assert from 'node:assert/strict';
import {dailySoup,line,matchSoup} from '../src/engines/dailySoup';
import {createEguneroChallenge} from '../src/data/egunero';
import {activityFixture} from './activityFixture';

const terms=['begi','sudur','azal','bihotz','bular','belaun'].map(eu=>({code:eu,eu}));
test('Daily review is deterministic and all targets can be selected horizontally or vertically',()=>{
  const counts=new Set<number>();
  for(let i=0;i<366;i++){
    const day=new Date(Date.UTC(2028,0,i+1)).toISOString().slice(0,10);
    const source={terms,missed:['belaun']};
    const board=dailySoup(day,source)!;
    assert.deepEqual(board,dailySoup(day,source));
    assert.equal(board.words[0],'BELAUN');
    counts.add(board.words.length);
    for(const word of board.words){
      assert.ok(board.letters.some((_,a)=>[1,board.size].some(step=>{
        const b=a+step*(word.length-1);
        return matchSoup(board,a,b)?.word===word&&matchSoup(board,b,a)?.word===word;
      })));
    }
  }
  assert.deepEqual([...counts].sort(),[2,3,4]);
});
test('Reject diagonals, wraps, corrupted indices, repeated terms and multiword expressions',()=>{
  for(const [a,b] of [[5,7],[0,14],[-1,3],[2,36],[2,3.5]])assert.deepEqual(line(6,a,b),[]);
  assert.equal(dailySoup('day',{terms:[terms[0],{code:'a',eu:'BEGI'},{code:'b',eu:'bi hitz'}]}),null);
});
test('The daily crossword alone provides enough terms for a short review',()=>{
  const challenge=createEguneroChallenge(activityFixture());
  const board=dailySoup(challenge.date,{terms:challenge.crossword.entries.map(e=>e.card)});
  assert.equal(board?.words.length,2);
});
