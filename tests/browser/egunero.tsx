import {soupPaths} from '../../src/engines/dailySoup';
import {createRoot} from 'react-dom/client';
import App from '../../src/App';
import {activityFixture} from '../activityFixture';
import {createEguneroChallenge} from '../../src/data/egunero';
import '../../src/index.css';
import '../../src/styles/play.css';
import '../../src/styles/experience.css';
import '../../src/styles/osahitz.css';
const corpus=activityFixture();
const challenge=createEguneroChallenge(corpus);
// Test-only expected answers. This HTML/TSX is never included in the production build.
document.body.dataset.testEdition=JSON.stringify(challenge);
document.body.dataset.eguneroFixture=JSON.stringify({
  crossword:challenge.crossword.entries.map(e=>e.word),
  pairs:challenge.pairs.images.map(c=>challenge.pairs.words.findIndex(w=>w.id===c.id)),
  word:challenge.wordle.word, rebus:challenge.rebus.answer,
  paths:Object.values(soupPaths(challenge.soup)).map(paths=>paths[0].split('-').map(Number))
});
createRoot(document.getElementById('root')!).render(<App corpusLoader={async()=>({corpus})}/>);
import '../../src/styles/centres.css';
