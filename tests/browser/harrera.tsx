import {createRoot} from 'react-dom/client';
import App from '../../src/App';
import {harreraFixture} from '../harreraFixture';
import '../../src/index.css';
import '../../src/styles/play.css';
import '../../src/styles/experience.css';
import '../../src/styles/osahitz.css';
const corpus=harreraFixture();
if(new URLSearchParams(location.search).has('centreCases')){
  const cases=corpus.consultations!;
  cases[0]={...cases[0],code:'OSAHITZ-K3-care-TEST',level:'B2',source_code:'OSK-ERIZ-2023'};
}
createRoot(document.getElementById('root')!).render(<App corpusLoader={async()=>({corpus})}/>);
import '../../src/styles/centres.css';
