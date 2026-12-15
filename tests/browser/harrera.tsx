import {createRoot} from 'react-dom/client';
import App from '../../src/App';
import {harreraFixture} from '../harreraFixture';
import '../../src/index.css';
createRoot(document.getElementById('root')!).render(<App corpusLoader={async()=>({corpus:harreraFixture()})}/>);
import '../../src/styles/centres.css';
