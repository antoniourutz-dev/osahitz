import {createRoot} from 'react-dom/client';
import App from '../../src/App';
import {demo} from '../../src/data/clubApi';
import {openSaves} from '../../src/storage/resume';
import '../../src/index.css';
import '../../src/styles/play.css';
import '../../src/styles/experience.css';
import '../../src/styles/osahitz.css';
import '../../src/styles/centres.css';

if(!demo||!['127.0.0.1','localhost'].includes(location.hostname))throw Error('Local demo only');
const member=JSON.parse(localStorage.getItem('osahitz-centres-demo-v4')!);
await openSaves(member.alias,true);
createRoot(document.getElementById('root')!).render(<App/>);
